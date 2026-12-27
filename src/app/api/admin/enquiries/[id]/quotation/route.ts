import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { sendTransactionalEmail } from "@/lib/email";
import {
  adminEnquiryQuotationSchema,
  type EnquiryHistoryEntry,
} from "@/lib/enquiry/validators";
import { formatPrice } from "@/lib/format";
import { prisma } from "@/lib/prisma";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;
  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = adminEnquiryQuotationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quotation details." },
        { status: 400 }
      );
    }

    const existing = await prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }

    const { amount, message, validUntil } = parsed.data;
    const formattedAmount = formatPrice(amount);

    const emailResult = await sendTransactionalEmail({
      to: existing.email,
      subject: `Quotation for your ${existing.occasion} [${existing.enquiryNumber}] — Celebration Treasure`,
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #2d0a38; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4c0e5e;">Your Custom Quotation is Ready!</h2>
          <p>Hi ${escapeHtml(existing.fullName)},</p>
          <p>Thank you for enquiring about your <strong>${escapeHtml(existing.occasion)}</strong>.</p>
          <div style="background: #faf3f8; border: 1px solid #ead9f5; border-radius: 12px; padding: 16px 18px; margin: 16px 0;">
            <p style="margin: 0 0 6px;"><strong>Enquiry Reference:</strong> ${escapeHtml(existing.enquiryNumber)}</p>
            <p style="margin: 0 0 6px; font-size: 18px; color: #4c0e5e;"><strong>Quoted Price:</strong> ${escapeHtml(formattedAmount)}</p>
            ${validUntil ? `<p style="margin: 0;"><strong>Valid Until:</strong> ${escapeHtml(validUntil)}</p>` : ""}
          </div>
          <p style="white-space: pre-wrap; line-height: 1.6;">${escapeHtml(message)}</p>
          <p style="margin-top: 18px;">Reply to this email to confirm your quotation and start crafting your celebration!</p>
          <p style="font-size: 12px; color: #7c6788;">Prepared by ${escapeHtml(admin.name)} — Celebration Treasure</p>
        </div>
      `,
    });

    const existingHistory = Array.isArray(existing.history)
      ? (existing.history as unknown as EnquiryHistoryEntry[])
      : [];
    const nextHistory: EnquiryHistoryEntry[] = [
      ...existingHistory,
      {
        id: `evt_${Date.now()}_qt`,
        action: "Quotation Sent",
        actor: admin.name,
        timestamp: new Date().toISOString(),
        detail: `${formattedAmount}${validUntil ? ` (valid until ${validUntil})` : ""}${
          emailResult.sent ? " · Email delivered" : " · Logged locally (dev mail)"
        }`,
      },
    ];

    const enquiry = await prisma.enquiry.update({
      where: { id },
      data: {
        quotationAmount: amount,
        quotationMessage: message,
        quotationSentAt: new Date(),
        status: existing.status === "CONVERTED" ? "CONVERTED" : "QUOTATION_SENT",
        assignedToId: existing.assignedToId ?? admin.id,
        assignedToName: existing.assignedToName ?? admin.name,
        history: nextHistory as unknown as Prisma.InputJsonValue,
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_ENQUIRY_QUOTATION_SENT",
      entityType: "Enquiry",
      entityId: id,
      metadata: {
        enquiryNumber: existing.enquiryNumber,
        amount,
        emailDelivered: emailResult.sent,
      },
      request,
    });

    return NextResponse.json({
      enquiry,
      emailDelivered: emailResult.sent,
      provider: emailResult.provider,
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to send quotation.");
  }
}
