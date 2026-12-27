import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminTicketReplySchema } from "@/lib/admin/validators";
import { sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

interface StoredReply {
  id: string;
  sentBy: string;
  sentAt: string;
  message: string;
  delivered: boolean;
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
    const parsed = adminTicketReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reply message." },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const ticketLabel = ticket.ticketNumber ?? ticket.id.slice(0, 8).toUpperCase();
    const emailResult = await sendTransactionalEmail({
      to: ticket.customerEmail,
      subject: `Re: ${ticket.subject} [${ticketLabel}] — Celebration Treasure Support`,
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #2d0a38; max-width: 560px;">
          <h3 style="color: #4c0e5e;">Hi ${escapeHtml(ticket.customerName)},</h3>
          <p style="white-space: pre-wrap;">${escapeHtml(parsed.data.message)}</p>
          <hr style="border: none; border-top: 1px solid #ead9f5; margin: 18px 0;" />
          <p style="font-size: 12px; color: #7c6788;">
            Ticket: ${escapeHtml(ticketLabel)} · Replied by ${escapeHtml(admin.name)} (Celebration Treasure Support)
          </p>
        </div>
      `,
    });

    const existingReplies = Array.isArray(ticket.replies)
      ? (ticket.replies as unknown as StoredReply[])
      : [];
    const nextReplies: StoredReply[] = [
      ...existingReplies,
      {
        id: `rep_${Date.now()}`,
        sentBy: admin.name,
        sentAt: new Date().toISOString(),
        message: parsed.data.message,
        delivered: emailResult.sent,
      },
    ];

    const nextStatus =
      parsed.data.nextStatus ?? (ticket.status === "OPEN" ? "IN_PROGRESS" : ticket.status);
    const resolvedAt =
      nextStatus === "RESOLVED" || nextStatus === "CLOSED"
        ? ticket.resolvedAt ?? new Date()
        : ticket.resolvedAt;

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: {
        replies: nextReplies as unknown as Prisma.InputJsonValue,
        lastRepliedAt: new Date(),
        status: nextStatus,
        resolvedAt,
        assignedToId: ticket.assignedToId ?? admin.id,
        assignedToName: ticket.assignedToName ?? admin.name,
      },
    });
    if (updated.ticketNumber) {
      await prisma.contact.updateMany({
        where: { ticketNumber: updated.ticketNumber },
        data: { status: updated.status },
      });
    }

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TICKET_REPLIED",
      entityType: "SupportTicket",
      entityId: id,
      metadata: {
        ticketNumber: ticketLabel,
        delivered: emailResult.sent,
        nextStatus,
      },
      request,
    });

    return NextResponse.json({
      ticket: updated,
      emailDelivered: emailResult.sent,
      provider: emailResult.provider,
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to send reply.");
  }
}
