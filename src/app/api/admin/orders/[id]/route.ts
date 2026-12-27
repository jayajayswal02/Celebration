import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminOrderPatchSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { response } = await requireAdminApi(request);
  if (response) return response;
  const { id } = await context.params;
  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        payments: true,
        coupon: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ order });
  } catch (err) {
    return handlePrismaError(err, "Failed to load order.");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminOrderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    await writeAuditLog({
      userId: admin.id,
      action: `ADMIN_ORDER_${parsed.data.status}`,
      entityType: "Order",
      entityId: id,
      metadata: { orderNumber: order.orderNumber, status: order.status },
      request,
    });

    return NextResponse.json({ order });
  } catch (err) {
    return handlePrismaError(err, "Failed to update order status.");
  }
}
