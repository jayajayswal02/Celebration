import { NextRequest, NextResponse } from "next/server";
import type { GameCategoryType, Prisma } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminGameItemSchema } from "@/lib/admin/validators";
import { listActiveRooms } from "@/lib/games/room-store";
import { prisma } from "@/lib/prisma";

const VALID_GAME_CATS = new Set([
  "ROMANTIC",
  "COUPLE",
  "KIDS",
  "OFFICE",
  "COLLEGE",
  "PARTY",
  "CREATIVE",
  "BIRTHDAY",
  "WEDDING",
  "FESTIVAL",
]);

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.GameItemWhereInput = {};
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { slug: { contains: params.search, mode: "insensitive" } },
        { description: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.category && VALID_GAME_CATS.has(params.category.toUpperCase())) {
      where.category = params.category.toUpperCase() as GameCategoryType;
    }
    if (params.status === "active") where.isActive = true;
    else if (params.status === "inactive") where.isActive = false;
    else if (params.status === "multiplayer") where.isMultiplayer = true;

    const [total, items] = await Promise.all([
      prisma.gameItem.count({ where }),
      prisma.gameItem.findMany({
        where,
        include: { _count: { select: { tournaments: true } } },
        orderBy:
          params.sortBy === "playCount"
            ? { playCount: params.sortOrder }
            : params.sortBy === "purchaseCount"
            ? { purchaseCount: params.sortOrder }
            : { createdAt: params.sortOrder },
        skip: params.skip,
        take: params.limit,
      }),
    ]);

    return NextResponse.json({
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
      activeRooms: listActiveRooms(),
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load games.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminGameItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid game data" },
        { status: 400 }
      );
    }

    const game = await prisma.gameItem.create({
      data: {
        slug: parsed.data.slug,
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        price: parsed.data.price,
        discountPrice: parsed.data.discountPrice ?? null,
        isMultiplayer: parsed.data.isMultiplayer,
        maxPlayers: parsed.data.maxPlayers,
        config: parsed.data.config as Prisma.InputJsonValue,
        rewards: parsed.data.rewards as Prisma.InputJsonValue,
        leaderboard: parsed.data.leaderboard as Prisma.InputJsonValue,
        imageUrl: parsed.data.imageUrl ?? null,
        isFeatured: parsed.data.isFeatured,
        isActive: parsed.data.isActive,
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_GAME_CREATED",
      entityType: "GameItem",
      entityId: game.id,
      metadata: { title: game.title, category: game.category },
      request,
    });

    return NextResponse.json({ game }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create game.");
  }
}
