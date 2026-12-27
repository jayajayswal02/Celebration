import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminTemplateSchema } from "@/lib/admin/validators";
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
    const parsed = adminTemplateSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid template update" },
        { status: 400 }
      );
    }

    const data: Prisma.TemplateUpdateInput = {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.slug !== undefined ? { slug: parsed.data.slug } : {}),
      ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
      ...(parsed.data.componentKey !== undefined ? { componentKey: parsed.data.componentKey } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.previewImageUrl !== undefined
        ? { previewImageUrl: parsed.data.previewImageUrl }
        : {}),
      ...(parsed.data.demoData !== undefined
        ? { demoData: parsed.data.demoData as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.supportedThemes !== undefined
        ? { supportedThemes: parsed.data.supportedThemes as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    };

    const template = await prisma.template.update({
      where: { id },
      data,
      include: {
        _count: { select: { products: true, celebrations: true, customizationFields: true } },
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TEMPLATE_UPDATED",
      entityType: "Template",
      entityId: id,
      request,
    });

    return NextResponse.json({ template });
  } catch (err) {
    return handlePrismaError(err, "Failed to update template.");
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
    await prisma.template.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TEMPLATE_DELETED",
      entityType: "Template",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete template.");
  }
}
