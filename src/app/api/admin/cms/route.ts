import { NextRequest, NextResponse } from "next/server";
import type { CmsItemType, Prisma } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminCmsSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

const CMS_TYPES = new Set([
  "HERO",
  "BANNER",
  "FEATURED_PRODUCT",
  "FEATURED_GAME",
  "OCCASION_HIGHLIGHT",
  "TESTIMONIAL",
  "FAQ",
  "BLOG",
  "FOOTER",
]);

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.CmsItemWhereInput = {};
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { subtitle: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.type && CMS_TYPES.has(params.type.toUpperCase())) {
      where.type = params.type.toUpperCase() as CmsItemType;
    }

    const [total, items] = await Promise.all([
      prisma.cmsItem.count({ where }),
      prisma.cmsItem.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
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
    return handlePrismaError(err, "Failed to load CMS content.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminCmsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid content item" },
        { status: 400 }
      );
    }

    const item = await prisma.cmsItem.create({
      data: {
        ...parsed.data,
        metadata: parsed.data.metadata as Prisma.InputJsonValue,
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_CMS_CREATED",
      entityType: "CmsItem",
      entityId: item.id,
      metadata: { type: item.type, title: item.title },
      request,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create content block.");
  }
}
