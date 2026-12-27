import { NextRequest, NextResponse } from "next/server";
import type { EnquiryStatus, Prisma } from "@prisma/client";
import { handlePrismaError, parseListParams, requireAdminApi } from "@/lib/admin/auth";
import { ENQUIRY_STATUSES } from "@/lib/enquiry/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const occasion = (request.nextUrl.searchParams.get("occasion") ?? "").trim();
    const statusUpper = params.status.toUpperCase();

    const where: Prisma.EnquiryWhereInput = {};

    if (statusUpper && (ENQUIRY_STATUSES as readonly string[]).includes(statusUpper)) {
      where.status = statusUpper as EnquiryStatus;
    }

    if (occasion) {
      where.occasion = occasion;
    }

    if (params.search) {
      where.OR = [
        { enquiryNumber: { contains: params.search, mode: "insensitive" } },
        { fullName: { contains: params.search, mode: "insensitive" } },
        { email: { contains: params.search, mode: "insensitive" } },
        { mobileNumber: { contains: params.search, mode: "insensitive" } },
        { occasion: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [total, items, statusCountsRaw, staff, products] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: params.skip,
        take: params.limit,
      }),
      prisma.enquiry.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.user.findMany({
        where: { role: { name: { in: ["ADMIN", "MODERATOR"] } }, isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { id: true, title: true, price: true, discountPrice: true },
        orderBy: { title: "asc" },
        take: 100,
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const s of ENQUIRY_STATUSES) {
      statusCounts[s] = 0;
    }
    for (const row of statusCountsRaw) {
      statusCounts[row.status] = row._count._all;
    }

    return NextResponse.json({
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
      statusCounts,
      staff,
      products,
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load enquiries.");
  }
}
