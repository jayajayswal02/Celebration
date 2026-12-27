import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminGameItemSchema } from "@/lib/admin/validators";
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
    const parsed = adminGameItemSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid game update" },
        { status: 400 }
      );
    }

    const data: Prisma.GameItemUpdateInput = {
      ...(parsed.data.slug !== undefined ? { slug: parsed.data.slug } : {}),
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.price !== undefined ? { price: parsed.data.price } : {}),
      ...(parsed.data.discountPrice !== undefined
        ? { discountPrice: parsed.data.discountPrice }
        : {}),
      ...(parsed.data.isMultiplayer !== undefined
        ? { isMultiplayer: parsed.data.isMultiplayer }
        : {}),
      ...(parsed.data.maxPlayers !== undefined ? { maxPlayers: parsed.data.maxPlayers } : {}),
      ...(parsed.data.config !== undefined
        ? { config: parsed.data.config as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.rewards !== undefined
        ? { rewards: parsed.data.rewards as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.leaderboard !== undefined
        ? { leaderboard: parsed.data.leaderboard as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.imageUrl !== undefined ? { imageUrl: parsed.data.imageUrl } : {}),
      ...(parsed.data.isFeatured !== undefined ? { isFeatured: parsed.data.isFeatured } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    };

    const game = await prisma.gameItem.update({ where: { id }, data });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_GAME_UPDATED",
      entityType: "GameItem",
      entityId: id,
      request,
    });
    return NextResponse.json({ game });
  } catch (err) {
    return handlePrismaError(err, "Failed to update game.");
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
    await prisma.gameItem.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_GAME_DELETED",
      entityType: "GameItem",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete game.");
  }
}
