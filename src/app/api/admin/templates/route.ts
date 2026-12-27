import { NextRequest, NextResponse } from "next/server";
import type { Prisma, TemplateType } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminTemplateSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.TemplateWhereInput = {};
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { slug: { contains: params.search, mode: "insensitive" } },
        { componentKey: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.type && ["WEBSITE", "INVITATION", "GIFT", "EXPERIENCE"].includes(params.type)) {
      where.type = params.type as TemplateType;
    }
    if (params.status === "active") where.isActive = true;
    else if (params.status === "inactive") where.isActive = false;

    const [total, items] = await Promise.all([
      prisma.template.count({ where }),
      prisma.template.findMany({
        where,
        include: {
          _count: { select: { products: true, celebrations: true, customizationFields: true } },
        },
        orderBy: { createdAt: "desc" },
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
    return handlePrismaError(err, "Failed to load templates.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid template data" },
        { status: 400 }
      );
    }

    const template = await prisma.template.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        type: parsed.data.type,
        componentKey: parsed.data.componentKey,
        description: parsed.data.description ?? null,
        previewImageUrl: parsed.data.previewImageUrl ?? null,
        demoData: parsed.data.demoData as Prisma.InputJsonValue,
        supportedThemes: parsed.data.supportedThemes as Prisma.InputJsonValue,
        isActive: parsed.data.isActive,
      },
      include: {
        _count: { select: { products: true, celebrations: true, customizationFields: true } },
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TEMPLATE_CREATED",
      entityType: "Template",
      entityId: template.id,
      metadata: { name: template.name, type: template.type },
      request,
    });

    return NextResponse.json({ template }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create template.");
  }
}
