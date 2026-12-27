import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { contactInquirySchema } from "@/lib/contact/validators";
import { verifySameOrigin } from "@/lib/csrf";
import { sendTransactionalEmail } from "@/lib/email";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function generateTicketNumber(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CT-${year}-${code}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`contact:${ip}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Please wait ${rl.retryAfterSeconds} seconds and try again.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = contactInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please check the form fields." },
        { status: 400 }
      );
    }

    const { fullName, email, category, orderId, message, website } = parsed.data;

    // Honeypot spam trap: return a normal-looking response without persisting
    if (website && website.trim().length > 0) {
      return NextResponse.json({
        ticketNumber: generateTicketNumber(),
        received: true,
      });
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Support inbox is temporarily unavailable. Please try again shortly." },
        { status: 503 }
      );
    }

    const currentUser = await getCurrentUser().catch(() => null);
    const ticketNumber = generateTicketNumber();
    const cleanOrderId = orderId?.trim() || null;

    if (typeof (prisma as unknown as { contact?: { create?: unknown } }).contact?.create !== "function") {
      console.error(
        "[contact-api] Stale Prisma client detected (missing `contact` delegate). Restart the server to reload @prisma/client."
      );
      return NextResponse.json(
        {
          error:
            "Server needs a quick restart to load the updated contact table. Please stop and restart npm run dev, then try again.",
        },
        { status: 503 }
      );
    }

    const [ticket] = await prisma.$transaction([
      prisma.supportTicket.create({
        data: {
          ticketNumber,
          userId: currentUser?.id ?? null,
          customerName: fullName,
          customerEmail: email,
          category,
          orderId: cleanOrderId,
          subject: category,
          message,
          priority: category === "Billing & Refunds" ? "HIGH" : "MEDIUM",
          status: "OPEN",
        },
      }),
      prisma.contact.create({
        data: {
          ticketNumber,
          fullName,
          email,
          category,
          orderId: cleanOrderId,
          message,
          status: "OPEN",
        },
      }),
    ]);

    // Notify all active admins in-app
    const admins = await prisma.user.findMany({
      where: { role: { name: "ADMIN" }, isActive: true },
      select: { id: true, email: true },
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((adm) => ({
          userId: adm.id,
          title: `New Inquiry ${ticketNumber}`,
          message: `${fullName} (${category}): ${message.slice(0, 120)}`,
          type: "SYSTEM",
          linkUrl: "/admin",
        })),
      });
    }

    // Send customer acknowledgment email (non-blocking failure)
    await sendTransactionalEmail({
      to: email,
      subject: `We received your inquiry [${ticketNumber}] — Celebration Treasure`,
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #2d0a38; max-width: 560px; margin: 0 auto;">
          <h2 style="color: #4c0e5e;">Hi ${escapeHtml(fullName)}, we&apos;ve got your message!</h2>
          <p>Thank you for reaching out to Celebration Treasure Support. Our team will reply within 24 business hours.</p>
          <p><strong>Ticket Number:</strong> ${escapeHtml(ticketNumber)}<br/>
          <strong>Category:</strong> ${escapeHtml(category)}<br/>
          ${cleanOrderId ? `<strong>Order ID:</strong> ${escapeHtml(cleanOrderId)}<br/>` : ""}</p>
          <p style="background: #faf3f8; padding: 12px 14px; border-radius: 8px; border: 1px solid #ead9f5;">
            ${escapeHtml(message)}
          </p>
          <p style="font-size: 12px; color: #7c6788;">Every Celebration. One Destination. — Celebration Treasure Support</p>
        </div>
      `,
    }).catch(() => {});

    // Send admin alert email to configured support inbox / primary admin
    const adminInbox =
      admins[0]?.email ?? process.env.EMAIL_FROM ?? "hello@celebrationtreasure.com";
    await sendTransactionalEmail({
      to: adminInbox,
      subject: `[Admin Alert] New Contact Inquiry ${ticketNumber} (${category})`,
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #2d0a38; max-width: 560px;">
          <h3 style="color: #4c0e5e;">New Customer Support Inquiry</h3>
          <p><strong>Ticket:</strong> ${escapeHtml(ticketNumber)}<br/>
          <strong>From:</strong> ${escapeHtml(fullName)} (${escapeHtml(email)})<br/>
          <strong>Category:</strong> ${escapeHtml(category)}<br/>
          ${cleanOrderId ? `<strong>Order ID:</strong> ${escapeHtml(cleanOrderId)}<br/>` : ""}</p>
          <p style="background: #faf3f8; padding: 12px 14px; border-radius: 8px;">${escapeHtml(message)}</p>
          <p>Open <strong>/admin → Customers → Support Requests</strong> to respond.</p>
        </div>
      `,
    }).catch(() => {});

    return NextResponse.json(
      {
        ticketNumber: ticket.ticketNumber ?? ticketNumber,
        id: ticket.id,
        received: true,
      },
      { status: 201 }
    );
  } catch (err) {
    const prismaErr = err as { code?: string; errorCode?: string; name?: string; message?: string };
    const code = prismaErr?.code ?? prismaErr?.errorCode ?? "";
    console.error("[contact-api] error:", code || prismaErr?.name, prismaErr?.message ?? err);

    if (code === "P1001" || code === "P1002" || code === "P1017") {
      return NextResponse.json(
        { error: "Database connection is temporarily unavailable. Please try again in a moment." },
        { status: 503 }
      );
    }

    if (code === "P2021" || code === "P2022" || prismaErr?.name === "PrismaClientValidationError") {
      return NextResponse.json(
        {
          error:
            "Server schema is out of sync. Please stop and restart npm run dev, then try again.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Unable to submit your inquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
