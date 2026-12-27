import { NextRequest, NextResponse } from "next/server";
import type { PaymentStatus, Prisma } from "@prisma/client";
import { handlePrismaError, parseListParams, requireAdminApi } from "@/lib/admin/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.PaymentWhereInput = {};
    if (params.search) {
      where.OR = [
        { razorpayOrderId: { contains: params.search, mode: "insensitive" } },
        { razorpayPaymentId: { contains: params.search, mode: "insensitive" } },
        { order: { orderNumber: { contains: params.search, mode: "insensitive" } } },
        { user: { email: { contains: params.search, mode: "insensitive" } } },
      ];
    }
    if (
      params.status &&
      ["CREATED", "AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"].includes(params.status)
    ) {
      where.status = params.status as PaymentStatus;
    }

    const [total, items] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        include: {
          order: { select: { id: true, orderNumber: true, status: true, billingName: true } },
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
    return handlePrismaError(err, "Failed to load payments.");
  }
}
