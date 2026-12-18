import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const body = (await request.json()) as {
      playerName?: string;
      score?: number;
    };
    const playerName = String(body.playerName ?? "").trim().slice(0, 60);
    const score = Math.max(0, Math.min(10000, Number(body.score ?? 0)));

    if (!playerName) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    if (!isDatabaseConfigured() || id.startsWith("demo-")) {
      return NextResponse.json({
        entry: { name: playerName, score },
        persisted: false,
      });
    }

    const game = await prisma.game.findFirst({
      where: { celebrationId: id, isActive: true },
    });

    if (!game) {
      const created = await prisma.game.create({
        data: {
          celebrationId: id,
          type: "COUPLE_QUIZ",
          title: "Celebration Trivia",
          config: {},
          leaderboard: [{ name: playerName, score }],
        },
      });
      return NextResponse.json({ leaderboard: created.leaderboard, persisted: true });
    }

    const currentBoard = Array.isArray(game.leaderboard)
      ? (game.leaderboard as Array<{ name: string; score: number }>)
      : [];
    const nextBoard = [...currentBoard, { name: playerName, score }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    await prisma.game.update({
      where: { id: game.id },
      data: { leaderboard: nextBoard },
    });

    return NextResponse.json({ leaderboard: nextBoard, persisted: true });
  } catch {
    return NextResponse.json({ error: "Failed to save score" }, { status: 500 });
  }
}
