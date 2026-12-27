"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const SUSPECTS = [
  { id: "vamp", name: "Count Velvet", emoji: "🧛", alibi: "I was sipping tomato juice in the cellar all evening." },
  { id: "witch", name: "Hazel Broom", emoji: "🧙‍♀️", alibi: "I was brewing cinnamon cider — notice zero glitter on my cloak!" },
  { id: "ghost", name: "Booington", emoji: "👻", alibi: "I floated near the chandelier — I can't even lift a pumpkin!" },
  { id: "mummy", name: "Tut Wrap", emoji: "🧻", alibi: "I was dancing in the ballroom! My bandages never touched frosting." },
];

const CLUES = [
  { id: "c1", emoji: "✨", x: 22, y: 38, text: "Purple Glitter Trail found near the empty Pumpkin pedestal!" },
  { id: "c2", emoji: "🪶", x: 64, y: 66, text: "A tiny broomstick straw was snagged on the velvet rope!" },
  { id: "c3", emoji: "🍵", x: 78, y: 30, text: "Warm cinnamon cider spilled right beside the trapdoor!" },
];

export default function HalloweenMysteryGame({ onFinish }: GameProps) {
  const [light, setLight] = useState({ x: 50, y: 50 });
  const [found, setFound] = useState<string[]>([]);
  const [accused, setAccused] = useState<string | null>(null);
  const [msg, setMsg] = useState("Move your flashlight across the haunted room to uncover 3 hidden clues!");

  function collectClue(id: string, text: string) {
    gameSfx.coin();
    setMsg(text);
    setFound((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  function accuse(id: string) {
    setAccused(id);
    const right = id === "witch";
    gameSfx.fanfare();
    triggerConfetti(right ? ["#c2410c", "#facc15", "#7e22ce"] : ["#475569", "#ef4444"]);
    onFinish(right ? 400 + found.length * 50 : 120, { completed: true });
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <span className={shared.hudPill}>🔦 Clues Found: {found.length} / {CLUES.length}</span>
        <span className={shared.hudPill}>🎃 Case: Missing Golden Pumpkin</span>
      </div>

      {accused ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>{accused === "witch" ? "🎃🔍✨" : "👻💨"}</div>
          <h3 className={shared.resultTitle}>
            {accused === "witch" ? "Case Solved! Hazel Broom Did It!" : "Oops! Wrong Suspect!"}
          </h3>
          <p className={shared.resultSub}>
            The purple glitter, broomstick straw, and spilled cinnamon cider gave Hazel away — she borrowed the Golden Pumpkin for her Halloween soup contest!
          </p>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setAccused(null);
              setFound([]);
              setMsg("Sweep the room again with your flashlight!");
            }}
          >
            Play Again
          </button>
        </div>
      ) : (
        <>
          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setLight({
                x: ((e.clientX - rect.left) / rect.width) * 100,
                y: ((e.clientY - rect.top) / rect.height) * 100,
              });
            }}
            style={{
              position: "relative",
              height: 290,
              borderRadius: 22,
              overflow: "hidden",
              background: "linear-gradient(135deg, #1f1135 0%, #3b0764 60%, #7c2d12 100%)",
              border: "3px solid #f97316",
              cursor: "crosshair",
              touchAction: "none",
            }}
          >
            {/* Flashlight mask overlay */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background: `radial-gradient(circle 92px at ${light.x}% ${light.y}%, transparent 0%, rgba(12,6,22,0.92) 95%)`,
                zIndex: 4,
              }}
            />
            {CLUES.map((cl) => (
              <button
                key={cl.id}
                type="button"
                onClick={() => collectClue(cl.id, cl.text)}
                style={{
                  position: "absolute",
                  left: `${cl.x}%`,
                  top: `${cl.y}%`,
                  transform: "translate(-50%, -50%)",
                  background: "rgba(255,255,255,0.16)",
                  border: "2px solid #facc15",
                  borderRadius: "50%",
                  width: 52,
                  height: 52,
                  fontSize: "1.6rem",
                  cursor: "pointer",
                  zIndex: 2,
                }}
              >
                {cl.emoji}
              </button>
            ))}
          </div>

          <div className={shared.feedbackWarn} style={{ textAlign: "center" }}>{msg}</div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
            {SUSPECTS.map((s) => (
              <div key={s.id} style={{ background: "#fff7ed", borderRadius: 16, padding: 14, border: "1.5px solid rgba(194,65,12,0.22)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <div style={{ fontSize: "1.9rem" }}>{s.emoji}</div>
                  <strong style={{ color: "#7c2d12" }}>{s.name}</strong>
                  <p style={{ fontSize: "0.8rem", color: "#5e446b", marginTop: 4 }}>&ldquo;{s.alibi}&rdquo;</p>
                </div>
                <button type="button" className={shared.primaryBtn} onClick={() => accuse(s.id)}>
                  Accuse
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
