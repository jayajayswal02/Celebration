import type { GameRoomState, RoomEvent, RoomPlayer } from "./types";

type RoomListener = (state: GameRoomState) => void;

interface RoomManager {
  rooms: Map<string, GameRoomState>;
  listeners: Map<string, Set<RoomListener>>;
}

const globalForRooms = globalThis as unknown as {
  __ctGameRoomManager?: RoomManager;
};

function getManager(): RoomManager {
  if (!globalForRooms.__ctGameRoomManager) {
    globalForRooms.__ctGameRoomManager = {
      rooms: new Map(),
      listeners: new Map(),
    };
  }
  return globalForRooms.__ctGameRoomManager;
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  const manager = getManager();
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!manager.rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function makeId(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function pruneOldRooms() {
  const manager = getManager();
  const cutoff = Date.now() - 1000 * 60 * 60 * 6; // 6 hours
  for (const [code, room] of manager.rooms.entries()) {
    const updated = new Date(room.updatedAt).getTime();
    if (Number.isFinite(updated) && updated < cutoff) {
      manager.rooms.delete(code);
      manager.listeners.delete(code);
    }
  }
}

function notify(code: string, state: GameRoomState) {
  const manager = getManager();
  const set = manager.listeners.get(code);
  if (!set) return;
  for (const listener of set) {
    try {
      listener(state);
    } catch {
      // Ignore closed stream errors
    }
  }
}

function pushEvent(room: GameRoomState, event: Omit<RoomEvent, "id" | "createdAt">) {
  room.events.push({
    ...event,
    id: makeId("evt"),
    createdAt: new Date().toISOString(),
  });
  if (room.events.length > 60) {
    room.events = room.events.slice(-60);
  }
}

export function createGameRoom(params: {
  gameSlug: string;
  hostName: string;
  hostAvatar: string;
  initialSharedState?: Record<string, unknown>;
}): { room: GameRoomState; playerId: string } {
  pruneOldRooms();
  const manager = getManager();
  const code = generateCode();
  const playerId = makeId("pl");
  const now = new Date().toISOString();

  const host: RoomPlayer = {
    id: playerId,
    name: params.hostName.trim().slice(0, 28) || "Host",
    avatar: params.hostAvatar || "🎉",
    score: 0,
    isHost: true,
    connectedAt: now,
    lastSeenAt: now,
    status: "ready",
  };

  const room: GameRoomState = {
    code,
    gameSlug: params.gameSlug,
    hostId: playerId,
    phase: "lobby",
    round: 1,
    players: [host],
    sharedState: params.initialSharedState ?? {},
    events: [
      {
        id: makeId("evt"),
        type: "room_created",
        playerId,
        playerName: host.name,
        data: { message: `${host.name} created the room` },
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  manager.rooms.set(code, room);
  return { room, playerId };
}

export function getGameRoom(code: string): GameRoomState | null {
  const normalized = code.trim().toUpperCase();
  return getManager().rooms.get(normalized) ?? null;
}

export function joinGameRoom(params: {
  code: string;
  name: string;
  avatar: string;
  existingPlayerId?: string;
}): { room: GameRoomState; playerId: string } | null {
  const normalized = params.code.trim().toUpperCase();
  const room = getManager().rooms.get(normalized);
  if (!room) return null;

  const now = new Date().toISOString();
  if (params.existingPlayerId) {
    const found = room.players.find((p) => p.id === params.existingPlayerId);
    if (found) {
      found.name = params.name.trim().slice(0, 28) || found.name;
      found.avatar = params.avatar || found.avatar;
      found.lastSeenAt = now;
      room.updatedAt = now;
      notify(normalized, room);
      return { room, playerId: found.id };
    }
  }

  const playerId = makeId("pl");
  const player: RoomPlayer = {
    id: playerId,
    name: params.name.trim().slice(0, 28) || `Guest ${room.players.length + 1}`,
    avatar: params.avatar || "✨",
    score: 0,
    isHost: false,
    connectedAt: now,
    lastSeenAt: now,
    status: "ready",
  };
  room.players.push(player);
  room.updatedAt = now;
  pushEvent(room, {
    type: "player_joined",
    playerId,
    playerName: player.name,
    data: { message: `${player.name} joined the party` },
  });
  notify(normalized, room);
  return { room, playerId };
}

export interface RoomActionInput {
  action:
    | "set_phase"
    | "update_score"
    | "set_score"
    | "merge_state"
    | "player_payload"
    | "send_event"
    | "finish_game"
    | "reset_scores"
    | "leave";
  playerId?: string;
  phase?: GameRoomState["phase"];
  round?: number;
  delta?: number;
  score?: number;
  status?: string;
  sharedState?: Record<string, unknown>;
  payload?: unknown;
  eventType?: string;
  eventData?: unknown;
  winnerId?: string;
}

export function applyRoomAction(code: string, input: RoomActionInput): GameRoomState | null {
  const normalized = code.trim().toUpperCase();
  const room = getManager().rooms.get(normalized);
  if (!room) return null;

  const now = new Date().toISOString();
  const player = input.playerId ? room.players.find((p) => p.id === input.playerId) : undefined;
  if (player) {
    player.lastSeenAt = now;
  }

  switch (input.action) {
    case "set_phase": {
      if (input.phase) room.phase = input.phase;
      if (typeof input.round === "number") room.round = input.round;
      if (input.phase === "playing") room.winnerId = undefined;
      pushEvent(room, {
        type: "phase_changed",
        playerId: player?.id,
        playerName: player?.name,
        data: { phase: room.phase, round: room.round },
      });
      break;
    }
    case "update_score": {
      if (player && typeof input.delta === "number") {
        player.score = Math.max(0, Math.round(player.score + input.delta));
        pushEvent(room, {
          type: "score_updated",
          playerId: player.id,
          playerName: player.name,
          data: { score: player.score, delta: input.delta },
        });
      }
      break;
    }
    case "set_score": {
      if (player && typeof input.score === "number") {
        player.score = Math.max(0, Math.round(input.score));
      }
      break;
    }
    case "merge_state": {
      if (input.sharedState && typeof input.sharedState === "object") {
        room.sharedState = {
          ...room.sharedState,
          ...input.sharedState,
        };
      }
      break;
    }
    case "player_payload": {
      if (player) {
        player.payload = input.payload;
        if (input.status) player.status = input.status;
      }
      break;
    }
    case "send_event": {
      if (input.eventType) {
        pushEvent(room, {
          type: input.eventType,
          playerId: player?.id,
          playerName: player?.name,
          data: input.eventData,
        });
      }
      break;
    }
    case "finish_game": {
      room.phase = "finished";
      if (input.winnerId) {
        room.winnerId = input.winnerId;
      } else {
        const sorted = [...room.players].sort((a, b) => b.score - a.score);
        room.winnerId = sorted[0]?.id;
      }
      const winner = room.players.find((p) => p.id === room.winnerId);
      pushEvent(room, {
        type: "game_finished",
        playerId: winner?.id,
        playerName: winner?.name,
        data: { message: winner ? `${winner.name} wins!` : "Game finished!" },
      });
      break;
    }
    case "reset_scores": {
      for (const p of room.players) {
        p.score = 0;
        p.payload = undefined;
        p.status = "ready";
      }
      room.round = 1;
      room.phase = "lobby";
      room.winnerId = undefined;
      pushEvent(room, {
        type: "room_reset",
        playerId: player?.id,
        playerName: player?.name,
        data: { message: "Scores reset for a new match!" },
      });
      break;
    }
    case "leave": {
      if (player) {
        room.players = room.players.filter((p) => p.id !== player.id);
        pushEvent(room, {
          type: "player_left",
          playerId: player.id,
          playerName: player.name,
          data: { message: `${player.name} left the room` },
        });
        if (room.hostId === player.id && room.players.length > 0) {
          room.hostId = room.players[0].id;
          room.players[0].isHost = true;
        }
      }
      break;
    }
  }

  room.updatedAt = now;
  notify(normalized, room);
  return room;
}

export function listActiveRooms(): Array<{
  code: string;
  gameSlug: string;
  phase: GameRoomState["phase"];
  round: number;
  playerCount: number;
  updatedAt: string;
}> {
  pruneOldRooms();
  return Array.from(getManager().rooms.values()).map((room) => ({
    code: room.code,
    gameSlug: room.gameSlug,
    phase: room.phase,
    round: room.round,
    playerCount: room.players.length,
    updatedAt: room.updatedAt,
  }));
}

export function subscribeToRoom(code: string, listener: RoomListener): () => void {
  const normalized = code.trim().toUpperCase();
  const manager = getManager();
  let set = manager.listeners.get(normalized);
  if (!set) {
    set = new Set();
    manager.listeners.set(normalized, set);
  }
  set.add(listener);
  return () => {
    const current = manager.listeners.get(normalized);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      manager.listeners.delete(normalized);
    }
  };
}
