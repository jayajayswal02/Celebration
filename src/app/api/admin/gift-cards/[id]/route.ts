import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminGiftCardSchema } from "@/lib/admin/validators";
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
    const parsed = adminGiftCardSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid gift card update" },
        { status: 400 }
      );
    }

    const giftCard = await prisma.giftCard.update({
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
      action: "ADMIN_GIFT_CARD_UPDATED",
      entityType: "GiftCard",
      entityId: id,
      request,
    });

    return NextResponse.json({ giftCard });
  } catch (err) {
    return handlePrismaError(err, "Failed to update gift card.");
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
    await prisma.giftCard.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_GIFT_CARD_DELETED",
      entityType: "GiftCard",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete gift card.");
  }
}
