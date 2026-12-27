import { NextRequest, NextResponse } from "next/server";
import type { CelebrationStatus, Prisma } from "@prisma/client";
import { handlePrismaError, parseListParams, requireAdminApi } from "@/lib/admin/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.CelebrationWhereInput = {};
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { uniqueSlug: { contains: params.search, mode: "insensitive" } },
        { occasionType: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.status && ["DRAFT", "PUBLISHED", "ARCHIVED", "FLAGGED"].includes(params.status)) {
      where.status = params.status as CelebrationStatus;
    }
    if (params.type) {
      where.occasionType = { contains: params.type, mode: "insensitive" };
    }

    const [total, items] = await Promise.all([
      prisma.celebration.count({ where }),
      prisma.celebration.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          product: { select: { title: true } },
          _count: { select: { wishes: true, rsvps: true, media: true } },
        },
        orderBy:
          params.sortBy === "viewCount"
            ? { viewCount: params.sortOrder }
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
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load celebrations.");
  }
}
