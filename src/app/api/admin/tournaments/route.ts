import { NextRequest, NextResponse } from "next/server";
import {
  handlePrismaError,
  parseListParams,
  requireAdminApi,
  writeAuditLog,
} from "@/lib/admin/auth";
import { adminTournamentSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request);
  if (response) return response;

  try {
    const params = parseListParams(request.nextUrl.searchParams);
    const items = await prisma.gameTournament.findMany({
      include: { game: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.limit,
    });
    const total = await prisma.gameTournament.count();
    return NextResponse.json({
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to load tournaments.");
  }
}

export async function POST(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;

  try {
    const body = await request.json();
    const parsed = adminTournamentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid tournament data" },
        { status: 400 }
      );
    }
    const tournament = await prisma.gameTournament.create({
      data: {
        ...parsed.data,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TOURNAMENT_CREATED",
      entityType: "GameTournament",
      entityId: tournament.id,
      request,
    });
    return NextResponse.json({ tournament }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, "Failed to create tournament.");
  }
}
