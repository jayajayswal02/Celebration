import { NextRequest, NextResponse } from "next/server";
import type { EventInquiryStatus, EventType, Prisma } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminEventInquirySchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const where: Prisma.EventInquiryWhereInput = {};
    if (params.type === "CORPORATE" || params.type === "COLLEGE") {
      where.type = params.type as EventType;
    }
    if (
      params.status &&
      ["NEW", "CONTACTED", "PROPOSAL_SENT", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(
        params.status
      )
    ) {
      where.status = params.status as EventInquiryStatus;
    }
    if (params.search) {
      where.OR = [
        { organization: { contains: params.search, mode: "insensitive" } },
        { contactName: { contains: params.search, mode: "insensitive" } },
        { eventTitle: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.eventInquiry.count({ where }),
      prisma.eventInquiry.findMany({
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
    return handlePrismaError(err, "Failed to load event inquiries.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminEventInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event inquiry" },
        { status: 400 }
      );
    }

    const event = await prisma.eventInquiry.create({
      data: {
        ...parsed.data,
        eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null,
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: `ADMIN_${event.type}_EVENT_CREATED`,
      entityType: "EventInquiry",
      entityId: event.id,
      request,
    });
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create event inquiry.");
  }
}
