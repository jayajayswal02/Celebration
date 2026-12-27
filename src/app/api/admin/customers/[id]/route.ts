import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminCustomerPatchSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { response } = await requireAdminApi(request);
  if (response) return response;
  const { id } = await context.params;

  try {
    const customer = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        orders: {
          select: { id: true, orderNumber: true, totalAmount: true, status: true, createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        celebrations: {
          select: { id: true, title: true, uniqueSlug: true, status: true, viewCount: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });
    if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (err) {
    return handlePrismaError(err, "Failed to load customer details.");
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
    const parsed = adminCustomerPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid customer update." }, { status: 400 });
    }
    const customer = await prisma.user.update({
      where: { id },
      data: parsed.data,
      select: { id: true, name: true, email: true, phone: true, isActive: true },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CUSTOMER_UPDATED",
      entityType: "User",
      entityId: id,
      metadata: parsed.data,
      request,
    });
    return NextResponse.json({ customer });
  } catch (err) {
    return handlePrismaError(err, "Failed to update customer.");
  }
}
