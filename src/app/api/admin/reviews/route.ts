import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, parseListParams, requireAdminApi } from "@/lib/admin/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.ReviewWhereInput = {};
    if (params.search) {
      where.OR = [
        { comment: { contains: params.search, mode: "insensitive" } },
        { title: { contains: params.search, mode: "insensitive" } },
        { product: { title: { contains: params.search, mode: "insensitive" } } },
        { user: { name: { contains: params.search, mode: "insensitive" } } },
      ];
    }
    if (params.status === "approved") where.isApproved = true;
    else if (params.status === "hidden") where.isApproved = false;

    const [total, items] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        include: {
          product: { select: { id: true, title: true } },
          user: { select: { name: true, email: true } },
        },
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
    return handlePrismaError(err, "Failed to load reviews.");
  }
}
