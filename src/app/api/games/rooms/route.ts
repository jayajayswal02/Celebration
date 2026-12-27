import { NextRequest, NextResponse } from "next/server";
import { createGameRoom } from "@/lib/games/room-store";
import { getGameBySlug } from "@/lib/games/catalog";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      gameSlug?: string;
      hostName?: string;
      hostAvatar?: string;
      initialSharedState?: Record<string, unknown>;
    };

    const gameSlug = String(body.gameSlug ?? "").trim();
    if (!getGameBySlug(gameSlug)) {
      return NextResponse.json({ error: "Invalid game slug" }, { status: 400 });
    }

    const hostName = String(body.hostName ?? "Host").trim().slice(0, 28) || "Host";
    const hostAvatar = String(body.hostAvatar ?? "🎉").slice(0, 8) || "🎉";

    const result = createGameRoom({
      gameSlug,
      hostName,
      hostAvatar,
      initialSharedState:
        body.initialSharedState && typeof body.initialSharedState === "object"
          ? body.initialSharedState
          : undefined,
    });

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 });
  }
}
