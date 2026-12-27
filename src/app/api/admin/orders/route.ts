import { NextRequest, NextResponse } from "next/server";
import type { OrderStatus, Prisma } from "@prisma/client";
import { handlePrismaError, parseListParams, requireAdminApi } from "@/lib/admin/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.OrderWhereInput = {};
    if (params.search) {
      where.OR = [
        { orderNumber: { contains: params.search, mode: "insensitive" } },
        { billingName: { contains: params.search, mode: "insensitive" } },
        { billingEmail: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (
      params.status &&
      ["PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"].includes(params.status)
    ) {
      where.status = params.status as OrderStatus;
    }

    const [total, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          items: true,
          payments: { select: { id: true, status: true, razorpayPaymentId: true, amount: true } },
          coupon: { select: { code: true } },
        },
        orderBy:
          params.sortBy === "totalAmount"
            ? { totalAmount: params.sortOrder }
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
    return handlePrismaError(err, "Failed to load orders.");
  }
}
