import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminEventInquirySchema } from "@/lib/admin/validators";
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
    const parsed = adminEventInquirySchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event update." }, { status: 400 });
    }
    const event = await prisma.eventInquiry.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.eventDate !== undefined
          ? { eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null }
          : {}),
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_EVENT_UPDATED",
      entityType: "EventInquiry",
      entityId: id,
      request,
    });
    return NextResponse.json({ event });
  } catch (err) {
    return handlePrismaError(err, "Failed to update event inquiry.");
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
    await prisma.eventInquiry.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_EVENT_DELETED",
      entityType: "EventInquiry",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete event inquiry.");
  }
}
