import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { sendTransactionalEmail } from "@/lib/email";
import {
  enquirySubmissionSchema,
  type EnquiryHistoryEntry,
} from "@/lib/enquiry/validators";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function generateEnquiryNumber(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CT-ENQ-${year}-${code}`;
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
  const rl = checkRateLimit(`enquiry:${ip}`, 5, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Too many enquiries submitted. Please wait ${rl.retryAfterSeconds} seconds and try again.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = enquirySubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please review the form fields." },
        { status: 400 }
      );
    }

    const { name, number, email, occasion } = parsed.data;

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Enquiry service is temporarily unavailable. Please try again shortly." },
        { status: 503 }
      );
    }

    if (typeof (prisma as unknown as { enquiry?: { create?: unknown } }).enquiry?.create !== "function") {
      console.error(
        "[enquiry-api] Stale Prisma client detected (missing `enquiry` delegate). Restart server."
      );
      return NextResponse.json(
        {
          error:
            "Server needs a quick restart to load the new enquiries table. Please restart npm run dev and try again.",
        },
        { status: 503 }
      );
    }

    // Prevent accidental duplicate submissions within 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60_000);
    const duplicate = await prisma.enquiry.findFirst({
      where: {
        fullName: name,
        email,
        mobileNumber: number,
        occasion,
        createdAt: { gte: tenMinutesAgo },
      },
      select: { enquiryNumber: true },
    });

    if (duplicate) {
      return NextResponse.json(
        {
          error: `We already received this exact enquiry recently (Reference: ${duplicate.enquiryNumber}). Our team will reach out shortly!`,
          duplicateEnquiryNumber: duplicate.enquiryNumber,
        },
        { status: 409 }
      );
    }

    const currentUser = await getCurrentUser().catch(() => null);
    const enquiryNumber = generateEnquiryNumber();

    const initialHistory: EnquiryHistoryEntry[] = [
      {
        id: `evt_${Date.now()}`,
        action: "Enquiry Submitted",
        actor: name,
        timestamp: new Date().toISOString(),
        detail: `${occasion} enquiry`,
      },
    ];

    const enquiry = await prisma.enquiry.create({
      data: {
        enquiryNumber,
        userId: currentUser?.id ?? null,
        fullName: name,
        email,
        mobileNumber: number,
        occasion,
        status: "NEW",
        history: initialHistory as unknown as Prisma.InputJsonValue,
      },
    });

    // Notify all active admins in-app
    const admins = await prisma.user.findMany({
      where: { role: { name: "ADMIN" }, isActive: true },
      select: { id: true, email: true },
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((adm) => ({
          userId: adm.id,
          title: `New Enquiry ${enquiryNumber}`,
          message: `${name} · ${occasion}`,
          type: "SYSTEM",
          linkUrl: "/admin",
        })),
      });
    }

    // Customer acknowledgement email (non-blocking failure)
    await sendTransactionalEmail({
      to: email,
      subject: `We received your enquiry [${enquiryNumber}] — Celebration Treasure`,
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #2d0a38; max-width: 580px; margin: 0 auto;">
          <h2 style="color: #4c0e5e;">Thank you, ${escapeHtml(name)}!</h2>
          <p>We&apos;ve received your custom celebration enquiry and our team is excited to help bring your vision to life.</p>
          <div style="background: #faf3f8; padding: 14px 16px; border-radius: 10px; border: 1px solid #ead9f5; margin: 16px 0;">
            <p style="margin: 0 0 6px;"><strong>Enquiry Number:</strong> ${escapeHtml(enquiryNumber)}</p>
            <p style="margin: 0 0 6px;"><strong>Occasion:</strong> ${escapeHtml(occasion)}</p>
            <p style="margin: 0;"><strong>Status:</strong> New</p>
          </div>
          <p style="font-size: 12px; color: #7c6788; margin-top: 20px;">Every Celebration. One Destination. — Celebration Treasure</p>
        </div>
      `,
    }).catch(() => {});

    // Admin notification email
    const adminInbox =
      admins[0]?.email ?? process.env.EMAIL_FROM ?? "hello@celebrationtreasure.com";
    await sendTransactionalEmail({
      to: adminInbox,
      subject: `[Admin Alert] New Enquiry ${enquiryNumber} — ${occasion}`,
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #2d0a38; max-width: 580px;">
          <h3 style="color: #4c0e5e;">New Customer Enquiry</h3>
          <p>
            <strong>Reference:</strong> ${escapeHtml(enquiryNumber)}<br/>
            <strong>Customer:</strong> ${escapeHtml(name)} (${escapeHtml(email)} · ${escapeHtml(number)})<br/>
            <strong>Occasion:</strong> ${escapeHtml(occasion)}
          </p>
          <p>Open <strong>/admin → Enquiries</strong> to assign, quote, or convert to an order.</p>
        </div>
      `,
    }).catch(() => {});

    return NextResponse.json(
      {
        enquiryNumber: enquiry.enquiryNumber,
        id: enquiry.id,
        status: enquiry.status,
        received: true,
      },
      { status: 201 }
    );
  } catch (err) {
    const prismaErr = err as { code?: string; errorCode?: string; name?: string; message?: string };
    const code = prismaErr?.code ?? prismaErr?.errorCode ?? "";
    console.error("[enquiry-api] error:", code || prismaErr?.name, prismaErr?.message ?? err);

    if (code === "P1001" || code === "P1002" || code === "P1017") {
      return NextResponse.json(
        { error: "Database connection is temporarily unavailable. Please try again shortly." },
        { status: 503 }
      );
    }

    if (code === "P2021" || code === "P2022" || prismaErr?.name === "PrismaClientValidationError") {
      return NextResponse.json(
        { error: "Server schema is out of sync. Please restart npm run dev and try again." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Unable to submit your enquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
