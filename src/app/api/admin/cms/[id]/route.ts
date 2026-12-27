import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminCmsSchema } from "@/lib/admin/validators";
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
    const parsed = adminCmsSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid CMS update." }, { status: 400 });
    }
    const { metadata, ...rest } = parsed.data;
    const item = await prisma.cmsItem.update({
      where: { id },
      data: {
        ...rest,
        ...(metadata !== undefined ? { metadata: metadata as Prisma.InputJsonValue } : {}),
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CMS_UPDATED",
      entityType: "CmsItem",
      entityId: id,
      request,
    });
    return NextResponse.json({ item });
  } catch (err) {
    return handlePrismaError(err, "Failed to update CMS item.");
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
    await prisma.cmsItem.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CMS_DELETED",
      entityType: "CmsItem",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete CMS item.");
  }
}
