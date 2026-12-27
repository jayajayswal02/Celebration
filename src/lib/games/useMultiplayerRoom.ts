"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameRoomState } from "./types";

const AVATARS = ["🎉", "🦄", "🐼", "🦊", "👑", "🚀", "🌸", "🎸", "🦋", "🍀", "🎭", "✨"];

export function getAvatarChoices() {
  return AVATARS;
}

export function useMultiplayerRoom(gameSlug: string) {
  const [room, setRoom] = useState<GameRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const disconnectStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setConnected(false);
  }, []);

  const connectStream = useCallback(
    (code: string) => {
      disconnectStream();
      const source = new EventSource(`/api/games/rooms/${encodeURIComponent(code)}/stream`);
      eventSourceRef.current = source;

      source.onopen = () => {
        setConnected(true);
        setError(null);
      };

      source.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as { type?: string; room?: GameRoomState };
          if (parsed.room) {
            setRoom(parsed.room);
          }
        } catch {
          // Ignore malformed keep-alive
        }
      };

      source.onerror = () => {
        setConnected(false);
      };
    },
    [disconnectStream]
  );

  useEffect(() => {
    return () => {
      disconnectStream();
    };
  }, [disconnectStream]);

  const createRoom = useCallback(
    async (hostName: string, hostAvatar: string, initialSharedState?: Record<string, unknown>) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/games/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameSlug,
            hostName,
            hostAvatar,
            initialSharedState,
          }),
        });
        const data = (await res.json()) as {
          room?: GameRoomState;
          playerId?: string;
          error?: string;
        };
        if (!res.ok || !data.room || !data.playerId) {
          throw new Error(data.error || "Could not create room");
        }
        setRoom(data.room);
        setPlayerId(data.playerId);
        connectStream(data.room.code);
        return data.room;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create room");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [connectStream, gameSlug]
  );

  const joinRoom = useCallback(
    async (code: string, name: string, avatar: string) => {
      setBusy(true);
      setError(null);
      const cleanCode = code.trim().toUpperCase();
      try {
        const res = await fetch(`/api/games/rooms/${encodeURIComponent(cleanCode)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "join",
            name,
            avatar,
          }),
        });
        const data = (await res.json()) as {
          room?: GameRoomState;
          playerId?: string;
          error?: string;
        };
        if (!res.ok || !data.room || !data.playerId) {
          throw new Error(data.error || "Room not found — check the 6-letter code");
        }
        setRoom(data.room);
        setPlayerId(data.playerId);
        connectStream(data.room.code);
        return data.room;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to join room");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [connectStream]
  );

  const dispatchAction = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!room) return null;
      try {
        const res = await fetch(`/api/games/rooms/${encodeURIComponent(room.code)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerId,
            ...payload,
          }),
        });
        const data = (await res.json()) as { room?: GameRoomState; error?: string };
        if (!res.ok) {
          setError(data.error || "Action failed");
          return null;
        }
        if (data.room) setRoom(data.room);
        return data.room ?? null;
      } catch {
        setError("Connection error — please retry");
        return null;
      }
    },
    [playerId, room]
  );

  const leaveRoom = useCallback(async () => {
    if (room && playerId) {
      await fetch(`/api/games/rooms/${encodeURIComponent(room.code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "leave", playerId }),
      }).catch(() => {});
    }
    disconnectStream();
    setRoom(null);
    setPlayerId(null);
  }, [disconnectStream, playerId, room]);

  const currentPlayer = room?.players.find((p) => p.id === playerId) ?? null;
  const isHost = Boolean(currentPlayer?.isHost);

  return {
    room,
    playerId,
    currentPlayer,
    isHost,
    connected,
    busy,
    error,
    setError,
    createRoom,
    joinRoom,
    leaveRoom,
    dispatchAction,
    setPhase: (phase: GameRoomState["phase"], round?: number) =>
      dispatchAction({ action: "set_phase", phase, round }),
    updateScore: (delta: number, targetPlayerId?: string) =>
      dispatchAction({ action: "update_score", delta, playerId: targetPlayerId ?? playerId }),
    setScore: (score: number, targetPlayerId?: string) =>
      dispatchAction({ action: "set_score", score, playerId: targetPlayerId ?? playerId }),
    mergeSharedState: (sharedState: Record<string, unknown>) =>
      dispatchAction({ action: "merge_state", sharedState }),
    setPlayerPayload: (payload: unknown, status?: string) =>
      dispatchAction({ action: "player_payload", payload, status }),
    sendEvent: (eventType: string, eventData?: unknown) =>
      dispatchAction({ action: "send_event", eventType, eventData }),
    finishGame: (winnerId?: string) => dispatchAction({ action: "finish_game", winnerId }),
    resetScores: () => dispatchAction({ action: "reset_scores" }),
  };
}
