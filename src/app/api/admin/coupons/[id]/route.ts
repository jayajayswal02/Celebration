import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminCouponFullSchema } from "@/lib/admin/validators";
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
    const parsed = adminCouponFullSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coupon update." }, { status: 400 });
    }
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.expiresAt !== undefined
          ? { expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null }
          : {}),
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_COUPON_UPDATED",
      entityType: "Coupon",
      entityId: id,
      request,
    });
    return NextResponse.json({ coupon });
  } catch (err) {
    return handlePrismaError(err, "Failed to update coupon.");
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
    await prisma.coupon.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_COUPON_DELETED",
      entityType: "Coupon",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete coupon.");
  }
}
