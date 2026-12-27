import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminTournamentSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminTournamentSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid tournament update" },
        { status: 400 }
      );
    }
    const tournament = await prisma.gameTournament.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.startsAt !== undefined
          ? { startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null }
          : {}),
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TOURNAMENT_UPDATED",
      entityType: "GameTournament",
      entityId: id,
      request,
    });
    return NextResponse.json({ tournament });
  } catch (err) {
    return handlePrismaError(err, "Failed to update tournament.");
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    await prisma.gameTournament.delete({ where: { id } });
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_TOURNAMENT_DELETED",
      entityType: "GameTournament",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete tournament.");
  }
}
