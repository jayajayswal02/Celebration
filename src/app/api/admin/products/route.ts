import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminProductFullSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.ProductWhereInput = {};

    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { slug: { contains: params.search, mode: "insensitive" } },
        { shortDescription: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.category) where.categoryId = params.category;
    if (params.status === "active") where.isActive = true;
    else if (params.status === "inactive") where.isActive = false;
    else if (params.status === "featured") where.isFeatured = true;

    const orderByMap: Record<string, Prisma.ProductOrderByWithRelationInput> = {
      title: { title: params.sortOrder },
      price: { price: params.sortOrder },
      salesCount: { salesCount: params.sortOrder },
      createdAt: { createdAt: params.sortOrder },
    };
    const orderBy = orderByMap[params.sortBy] ?? { createdAt: "desc" };

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          template: { select: { id: true, name: true, type: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
        },
        orderBy,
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
    return handlePrismaError(err, "Failed to load products.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminProductFullSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product data" },
        { status: 400 }
      );
    }

    const { imageUrl, galleryImages, features, ...rest } = parsed.data;
    const allImages = [
      { url: imageUrl, altText: rest.title, isPrimary: true, displayOrder: 0 },
      ...(galleryImages ?? [])
        .filter((u) => u !== imageUrl)
        .map((url, idx) => ({
          url,
          altText: `${rest.title} ${idx + 2}`,
          isPrimary: false,
          displayOrder: idx + 1,
        })),
    ];

    const product = await prisma.product.create({
      data: {
        ...rest,
        features,
        images: { create: allImages },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        template: { select: { id: true, name: true, type: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_PRODUCT_CREATED",
      entityType: "Product",
      entityId: product.id,
      metadata: { title: product.title, price: product.price },
      request,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create product.");
  }
}
