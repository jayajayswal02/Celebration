import { NextRequest, NextResponse } from "next/server";
import type { Prisma, TicketPriority, TicketStatus } from "@prisma/client";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminTicketSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const priority = (request.nextUrl.searchParams.get("priority") ?? "").trim().toUpperCase();
    const where: Prisma.SupportTicketWhereInput = {};

    if (params.status && ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(params.status)) {
      where.status = params.status as TicketStatus;
    }
    if (priority && ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(priority)) {
      where.priority = priority as TicketPriority;
    }
    if (params.category) {
      where.category = params.category;
    }
    if (params.search) {
      where.OR = [
        { ticketNumber: { contains: params.search, mode: "insensitive" } },
        { subject: { contains: params.search, mode: "insensitive" } },
        { customerName: { contains: params.search, mode: "insensitive" } },
        { customerEmail: { contains: params.search, mode: "insensitive" } },
        { orderId: { contains: params.search, mode: "insensitive" } },
        { message: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [total, items, staff] = await Promise.all([
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: params.skip,
        take: params.limit,
      }),
      prisma.user.findMany({
        where: { role: { name: { in: ["ADMIN", "MODERATOR"] } }, isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
      staff,
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load support tickets.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid ticket" },
        { status: 400 }
      );
    }
    const ticket = await prisma.supportTicket.create({ data: parsed.data });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TICKET_CREATED",
      entityType: "SupportTicket",
      entityId: ticket.id,
      request,
    });
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create support ticket.");
  }
}
