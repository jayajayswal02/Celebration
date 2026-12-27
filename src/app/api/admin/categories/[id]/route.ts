import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminCategoryFullSchema } from "@/lib/admin/validators";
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
    const parsed = adminCategoryFullSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category update" },
        { status: 400 }
      );
    }

    const category = await prisma.category.update({
      where: { id },
      data: parsed.data,
      include: { _count: { select: { products: true } } },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CATEGORY_UPDATED",
      entityType: "Category",
      entityId: id,
      request,
    });

    return NextResponse.json({ category });
  } catch (err) {
    return handlePrismaError(err, "Failed to update category.");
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
    await prisma.category.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CATEGORY_DELETED",
      entityType: "Category",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete category.");
  }
}
