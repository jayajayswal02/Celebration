"use client";

import React, { useEffect, useState } from "react";
import { getAvatarChoices, type useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import styles from "./MultiplayerPanel.module.css";

interface MultiplayerPanelProps {
  gameSlug: string;
  gameTitle: string;
  mp: ReturnType<typeof useMultiplayerRoom>;
  onStartMatch?: () => void;
}

export function MultiplayerPanel({
  gameSlug,
  gameTitle,
  mp,
  onStartMatch,
}: MultiplayerPanelProps) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🎉");
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const avatars = getAvatarChoices();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedName = window.localStorage.getItem("ct_player_name");
    const savedAvatar = window.localStorage.getItem("ct_player_avatar");
    if (savedName) setName(savedName);
    if (savedAvatar) setAvatar(savedAvatar);
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    if (roomParam) {
      setJoinCode(roomParam.toUpperCase().slice(0, 6));
    }
  }, []);

  function persistIdentity(nextName: string, nextAvatar: string) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("ct_player_name", nextName);
    window.localStorage.setItem("ct_player_avatar", nextAvatar);
  }

  async function handleCreate() {
    const cleanName = name.trim() || "Party Host";
    persistIdentity(cleanName, avatar);
    await mp.createRoom(cleanName, avatar);
  }

  async function handleJoin() {
    const cleanName = name.trim() || "Guest";
    const cleanCode = joinCode.trim().toUpperCase();
    if (cleanCode.length < 4) {
      mp.setError("Enter a valid 6-character room code.");
      return;
    }
    persistIdentity(cleanName, avatar);
    await mp.joinRoom(cleanCode, cleanName, avatar);
  }

  function copyText(text: string, type: "code" | "link") {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopied(type);
    setTimeout(() => setCopied(null), 1800);
  }

  const inviteUrl =
    typeof window !== "undefined" && mp.room
      ? `${window.location.origin}/games/${gameSlug}?room=${mp.room.code}`
      : "";

  const sortedPlayers = mp.room
    ? [...mp.room.players].sort((a, b) => b.score - a.score)
    : [];
  const winner =
    mp.room?.phase === "finished"
      ? mp.room.players.find((p) => p.id === mp.room?.winnerId) ?? sortedPlayers[0]
      : null;

  if (!mp.room) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.liveBadge}>● Real-Time Room</span>
          <h4 className={styles.title}>Play {gameTitle} with Friends</h4>
          <p className={styles.sub}>
            Create a room or enter a friend&apos;s code. Players sync live scores, actions, and winners via real-time SSE.
          </p>
        </div>

        <div className={styles.identityRow}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Your Name</label>
            <input
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav"
              className={styles.input}
            />
          </div>
          <div className={styles.avatarWrap}>
            <label className={styles.label}>Avatar</label>
            <div className={styles.avatarGrid}>
              {avatars.slice(0, 8).map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`${styles.avatarBtn} ${avatar === av ? styles.avatarActive : ""}`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.actionsSplit}>
          <div className={styles.actionCard}>
            <span className={styles.cardHeading}>Host a New Room</span>
            <p className={styles.cardHint}>Get a shareable 6-letter code & invite link.</p>
            <button
              type="button"
              onClick={handleCreate}
              disabled={mp.busy}
              className={styles.primaryBtn}
            >
              {mp.busy ? "Creating..." : "Create Room"}
            </button>
          </div>

          <div className={styles.actionCard}>
            <span className={styles.cardHeading}>Join a Room</span>
            <input
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="CODE (e.g. AB12CD)"
              className={styles.codeInput}
            />
            <button
              type="button"
              onClick={handleJoin}
              disabled={mp.busy}
              className={styles.secondaryBtn}
            >
              {mp.busy ? "Joining..." : "Join Room"}
            </button>
          </div>
        </div>

        {mp.error && <p className={styles.error}>{mp.error}</p>}
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <div className={styles.activeTop}>
        <div>
          <div className={styles.statusLine}>
            <span className={mp.connected ? styles.dotLive : styles.dotWait}>
              {mp.connected ? "● Live Sync Connected" : "○ Reconnecting..."}
            </span>
            <span className={styles.phasePill}>
              {mp.room.phase === "lobby"
                ? "Lobby"
                : mp.room.phase === "finished"
                ? "Finished"
                : `Round ${mp.room.round}`}
            </span>
          </div>
          <div className={styles.codeDisplayRow}>
            <span className={styles.codeLabel}>Room Code</span>
            <strong className={styles.codeValue}>{mp.room.code}</strong>
            <button
              type="button"
              className={styles.copyChip}
              onClick={() => copyText(mp.room!.code, "code")}
            >
              {copied === "code" ? "Copied!" : "Copy Code"}
            </button>
            <button
              type="button"
              className={styles.copyChip}
              onClick={() => copyText(inviteUrl, "link")}
            >
              {copied === "link" ? "Link Copied!" : "Invite Friends"}
            </button>
          </div>
        </div>

        <div className={styles.hostControls}>
          {mp.isHost && mp.room.phase === "lobby" && onStartMatch && (
            <button type="button" className={styles.primaryBtn} onClick={onStartMatch}>
              Start Match
            </button>
          )}
          {mp.isHost && mp.room.phase === "finished" && (
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => void mp.resetScores()}
            >
              New Match
            </button>
          )}
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={() => void mp.leaveRoom()}
          >
            Leave
          </button>
        </div>
      </div>

      {winner && (
        <div className={styles.winnerBanner}>
          <span className={styles.trophy}>🏆</span>
          <div>
            <strong>Winner: {winner.avatar} {winner.name}</strong>
            <p>{winner.score} pts — celebration unlocked!</p>
          </div>
        </div>
      )}

      <div className={styles.roster}>
        {sortedPlayers.map((p, idx) => (
          <div
            key={p.id}
            className={`${styles.playerChip} ${p.id === mp.playerId ? styles.playerSelf : ""}`}
          >
            <span className={styles.rank}>#{idx + 1}</span>
            <span className={styles.pAvatar}>{p.avatar}</span>
            <div className={styles.pMeta}>
              <span className={styles.pName}>
                {p.name}
                {p.isHost ? " 👑" : ""}
                {p.id === mp.playerId ? " (You)" : ""}
              </span>
            </div>
            <span className={styles.pScore}>{p.score} pts</span>
          </div>
        ))}
      </div>

      {mp.error && <p className={styles.error}>{mp.error}</p>}
    </div>
  );
}
