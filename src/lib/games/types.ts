export type GameCategoryId =
  | "romantic"
  | "couple"
  | "kids"
  | "party"
  | "creative"
  | "birthday"
  | "wedding"
  | "festival";

export interface GameCategory {
  id: GameCategoryId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  accent: string;
  softBg: string;
  borderColor: string;
  gradient: string;
}

export interface GameDefinition {
  slug: string;
  title: string;
  categoryId: GameCategoryId;
  emoji: string;
  tagline: string;
  description: string;
  instructions: string[];
  mechanicTag: string;
  playersLabel: string;
  supportsMultiplayer: boolean;
  difficulty: "Easy" | "Medium" | "Hard";
  estimatedMinutes: string;
  accent: string;
  surfaceTint: string;
  keywords: string[];
}

export interface GameProgress {
  bestScore: number;
  lastScore: number;
  plays: number;
  completed: boolean;
  updatedAt: string;
  customNote?: string;
}

export interface RoomPlayer {
  id: string;
  name: string;
  avatar: string;
  score: number;
  isHost: boolean;
  connectedAt: string;
  lastSeenAt: string;
  status?: string;
  payload?: unknown;
}

export interface RoomEvent {
  id: string;
  type: string;
  playerId?: string;
  playerName?: string;
  data?: unknown;
  createdAt: string;
}

export interface GameRoomState {
  code: string;
  gameSlug: string;
  hostId: string;
  phase: "lobby" | "playing" | "round_end" | "finished";
  round: number;
  players: RoomPlayer[];
  sharedState: Record<string, unknown>;
  events: RoomEvent[];
  winnerId?: string;
  createdAt: string;
  updatedAt: string;
}
