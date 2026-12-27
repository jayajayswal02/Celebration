import { NextRequest, NextResponse } from "next/server";
import {
  applyRoomAction,
  getGameRoom,
  joinGameRoom,
  type RoomActionInput,
} from "@/lib/games/room-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = getGameRoom(code);
  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  return NextResponse.json({ room });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  try {
    const body = (await request.json()) as Omit<Partial<RoomActionInput>, "action"> & {
      action?: RoomActionInput["action"] | "join";
      name?: string;
      avatar?: string;
      existingPlayerId?: string;
    };

    if (body.action === "join") {
      const joined = joinGameRoom({
        code,
        name: String(body.name ?? "Guest"),
        avatar: String(body.avatar ?? "✨"),
        existingPlayerId: body.existingPlayerId,
      });
      if (!joined) {
        return NextResponse.json({ error: "Room not found" }, { status: 404 });
      }
      return NextResponse.json(joined);
    }

    const updated = applyRoomAction(code, body as RoomActionInput);
    if (!updated) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }
    return NextResponse.json({ room: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update room" }, { status: 500 });
  }
}
