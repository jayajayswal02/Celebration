"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const ROOMS = [
  {
    id: "living",
    name: "Living Room",
    emoji: "🛋️",
    bg: "#fff7ed",
    hotspots: [
      { id: "balloon", emoji: "🎈", label: "Golden Balloon", x: 24, y: 34, clue: "Digit #1 is 4 (count the party hats!)" },
      { id: "sofa", emoji: "🛋️", label: "Velvet Cushion", x: 56, y: 66, clue: "Just confetti crumbs here — keep searching!" },
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    emoji: "🍰",
    bg: "#fef2f2",
    hotspots: [
      { id: "jar", emoji: "🫙", label: "Cookie Jar", x: 32, y: 54, clue: "Digit #2 is 2 (the lucky twin candles!)" },
      { id: "fridge", emoji: "🧊", label: "Party Fridge", x: 74, y: 42, clue: "Mmm, chilled frosting! No digit inside." },
    ],
  },
  {
    id: "garden",
    name: "Garden",
    emoji: "🌻",
    bg: "#ecfdf5",
    hotspots: [
      { id: "lantern", emoji: "🏮", label: "Paper Lantern", x: 65, y: 32, clue: "Digit #3 is 7 (lucky stars above the arch!)" },
      { id: "pot", emoji: "🪴", label: "Flower Pot", x: 22, y: 72, clue: "Found a tiny ribbon bow, no code." },
    ],
  },
  {
    id: "vault",
    name: "Gift Vault",
    emoji: "🔐",
    bg: "#f5f3ff",
    hotspots: [],
  },
];

export default function BirthdayTreasureHunt({ onFinish }: GameProps) {
  const [roomId, setRoomId] = useState("living");
  const [foundClues, setFoundClues] = useState<string[]>([]);
  const [message, setMessage] = useState("Explore the rooms to find all 3 secret digits for the Gift Vault!");
  const [code, setCode] = useState(["0", "0", "0"]);
  const [unlocked, setUnlocked] = useState(false);

  const room = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0];

  function inspect(spotId: string, label: string, clue: string) {
    setMessage(`${label}: ${clue}`);
    if (["balloon", "jar", "lantern"].includes(spotId)) {
      gameSfx.coin();
      setFoundClues((prev) => (prev.includes(clue) ? prev : [...prev, clue]));
    } else {
      gameSfx.click();
    }
  }

  function tryVault() {
    if (code.join("") === "427") {
      setUnlocked(true);
      gameSfx.fanfare();
      triggerConfetti(["#b45309", "#facc15", "#db2777"]);
      onFinish(500, { completed: true });
    } else {
      gameSfx.wrong();
      setMessage("The Golden Vault didn't budge! Check the 3 digits from Living Room, Kitchen & Garden.");
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {ROOMS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`${shared.tabBtn} ${roomId === r.id ? shared.tabBtnActive : ""}`}
              onClick={() => setRoomId(r.id)}
            >
              {r.emoji} {r.name}
            </button>
          ))}
        </div>
        <span className={shared.hudPill}>🔑 Clues: {foundClues.length} / 3</span>
      </div>

      {unlocked ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🎁👑✨</div>
          <h3 className={shared.resultTitle}>Golden Birthday Vault Unlocked!</h3>
          <div className={shared.resultScore}>500 pts</div>
          <p className={shared.resultSub}>
            You cracked the secret code <strong>4-2-7</strong> and unlocked the grand birthday surprise!
          </p>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setUnlocked(false);
              setFoundClues([]);
              setCode(["0", "0", "0"]);
              setRoomId("living");
              setMessage("Explore again to rediscover the treasure!");
            }}
          >
            Play Again
          </button>
        </div>
      ) : room.id === "vault" ? (
        <div style={{ background: "linear-gradient(135deg, #3b0764, #7e22ce)", color: "#fff", borderRadius: 22, padding: 30, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <h3 style={{ color: "#fde68a", fontSize: "1.55rem" }}>🔐 Enter the 3-Digit Vault Code</h3>
          <div style={{ display: "flex", gap: 12 }}>
            {code.map((digit, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  gameSfx.tick();
                  setCode((c) => c.map((d, idx) => (idx === i ? String((Number(d) + 1) % 10) : d)));
                }}
                style={{ width: 68, height: 84, borderRadius: 16, background: "#fef3c7", color: "#3b0764", border: "3px solid #fff", fontSize: "2.2rem", fontWeight: 900, cursor: "pointer" }}
              >
                {digit}
              </button>
            ))}
          </div>
          <button type="button" className={shared.primaryBtn} style={{ background: "#facc15", color: "#3b0764" }} onClick={tryVault}>
            Unlock Gift Vault
          </button>
        </div>
      ) : (
        <div style={{ position: "relative", height: 300, borderRadius: 22, background: room.bg, border: "2px solid rgba(180,83,9,0.22)", overflow: "hidden" }}>
          {room.hotspots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => inspect(spot.id, spot.label, spot.clue)}
              style={{
                position: "absolute",
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                transform: "translate(-50%, -50%)",
                background: "#fff",
                border: "2px solid #f59e0b",
                borderRadius: 18,
                padding: "10px 14px",
                fontSize: "2.2rem",
                cursor: "pointer",
                boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
              }}
              aria-label={spot.label}
            >
              {spot.emoji}
            </button>
          ))}
        </div>
      )}

      <div className={shared.feedbackWarn} style={{ textAlign: "center" }}>{message}</div>

      {foundClues.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {foundClues.map((c, i) => (
            <span key={i} className={shared.hudPill}>📜 {c}</span>
          ))}
        </div>
      )}
    </div>
  );
}
