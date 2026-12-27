import { NextRequest, NextResponse } from "next/server";
import type { GiftCardStatus, Prisma } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminGiftCardSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.GiftCardWhereInput = {};
    if (params.search) {
      where.OR = [
        { code: { contains: params.search, mode: "insensitive" } },
        { recipientName: { contains: params.search, mode: "insensitive" } },
        { recipientEmail: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.status && ["ACTIVE", "REDEEMED", "EXPIRED", "DISABLED"].includes(params.status)) {
      where.status = params.status as GiftCardStatus;
    }

    const [total, items] = await Promise.all([
      prisma.giftCard.count({ where }),
      prisma.giftCard.findMany({
        where,
        orderBy: { createdAt: params.sortOrder },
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
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load gift cards.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminGiftCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid gift card data" },
        { status: 400 }
      );
    }

    const giftCard = await prisma.giftCard.create({
      data: {
        ...parsed.data,
        currentBalance: parsed.data.currentBalance ?? parsed.data.initialBalance,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_GIFT_CARD_CREATED",
      entityType: "GiftCard",
      entityId: giftCard.id,
      metadata: { code: giftCard.code, balance: giftCard.initialBalance },
      request,
    });

    return NextResponse.json({ giftCard }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create gift card.");
  }
}
