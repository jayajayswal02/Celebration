import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminTicketSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminTicketSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid ticket update." }, { status: 400 });
    }

    const existing = await prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const nextStatus = parsed.data.status ?? existing.status;
    let resolvedAt = existing.resolvedAt;
    if ((nextStatus === "RESOLVED" || nextStatus === "CLOSED") && !existing.resolvedAt) {
      resolvedAt = new Date();
    } else if (nextStatus === "OPEN" || nextStatus === "IN_PROGRESS") {
      resolvedAt = null;
    }

    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...parsed.data,
        resolvedAt,
      },
    });
    if (ticket.ticketNumber && parsed.data.status) {
      await prisma.contact.updateMany({
        where: { ticketNumber: ticket.ticketNumber },
        data: { status: ticket.status },
      });
    }
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TICKET_UPDATED",
      entityType: "SupportTicket",
      entityId: id,
      metadata: { status: ticket.status, assignedToName: ticket.assignedToName },
      request,
    });
    return NextResponse.json({ ticket });
  } catch (err) {
    return handlePrismaError(err, "Failed to update ticket.");
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    const deleted = await prisma.supportTicket.delete({ where: { id } });
    if (deleted.ticketNumber) {
      await prisma.contact.deleteMany({
        where: { ticketNumber: deleted.ticketNumber },
      });
    }
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TICKET_DELETED",
      entityType: "SupportTicket",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete ticket.");
  }
}
