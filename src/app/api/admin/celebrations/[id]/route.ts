import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminCelebrationPatchSchema } from "@/lib/admin/validators";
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
    const parsed = adminCelebrationPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid celebration update" },
        { status: 400 }
      );
    }

    const updated = await prisma.celebration.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.themeKey !== undefined ? { themeKey: parsed.data.themeKey } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.isPublic !== undefined ? { isPublic: parsed.data.isPublic } : {}),
        ...(parsed.data.occasionType !== undefined
          ? { occasionType: parsed.data.occasionType }
          : {}),
        ...(parsed.data.venue !== undefined ? { venue: parsed.data.venue } : {}),
        ...(parsed.data.customData !== undefined
          ? { customData: parsed.data.customData as Prisma.InputJsonValue }
          : {}),
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: `ADMIN_CELEBRATION_${parsed.data.status ?? "UPDATED"}`,
      entityType: "Celebration",
      entityId: id,
      request,
    });

    return NextResponse.json({ celebration: updated });
  } catch (err) {
    return handlePrismaError(err, "Failed to update celebration.");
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
    await prisma.celebration.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CELEBRATION_DELETED",
      entityType: "Celebration",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete celebration.");
  }
}
