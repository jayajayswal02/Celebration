import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminCategoryFullSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.CategoryWhereInput = {};
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { slug: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.type === "occasion") where.isOccasion = true;
    else if (params.type === "marketplace") where.isOccasion = false;
    if (params.status === "active") where.isActive = true;
    else if (params.status === "inactive") where.isActive = false;

    const [total, items] = await Promise.all([
      prisma.category.count({ where }),
      prisma.category.findMany({
        where,
        include: {
          parent: { select: { id: true, name: true } },
          _count: { select: { products: true } },
        },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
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
    return handlePrismaError(err, "Failed to load categories.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminCategoryFullSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category data" },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: parsed.data,
      include: { _count: { select: { products: true } } },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CATEGORY_CREATED",
      entityType: "Category",
      entityId: category.id,
      metadata: { name: category.name },
      request,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create category.");
  }
}
