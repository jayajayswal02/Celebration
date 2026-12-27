"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface Splash {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
}

const GULAL = [
  { name: "Magenta", hex: "#db2777" },
  { name: "Sun Yellow", hex: "#facc15" },
  { name: "Sky Cyan", hex: "#06b6d4" },
  { name: "Royal Purple", hex: "#7e22ce" },
  { name: "Emerald", hex: "#16a34a" },
  { name: "Tangerine", hex: "#f97316" },
];

export default function HoliColorChallenge({ onFinish }: GameProps) {
  const [selectedColor, setSelectedColor] = useState(GULAL[0].hex);
  const [splashes, setSplashes] = useState<Splash[]>([]);
  const [score, setScore] = useState(0);
  const [targetIdx, setTargetIdx] = useState(0);

  const targetColor = GULAL[targetIdx % GULAL.length];

  function throwGulal(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const next: Splash = {
      id: Date.now() + Math.random(),
      x,
      y,
      color: selectedColor,
      size: 56 + Math.random() * 54,
    };
    setSplashes((prev) => [...prev.slice(-45), next]);
    gameSfx.pop();

    const hitTarget = selectedColor === targetColor.hex;
    const pts = hitTarget ? 50 : 15;
    const nextScore = score + pts;
    setScore(nextScore);
    if (hitTarget) {
      gameSfx.coin();
      setTargetIdx((i) => i + 1);
      if (nextScore >= 300 && nextScore % 150 < 50) {
        triggerConfetti(GULAL.map((g) => g.hex));
        onFinish(nextScore, { completed: true });
      }
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill} style={{ background: targetColor.hex, color: targetColor.hex === "#facc15" ? "#111" : "#fff" }}>
            🎯 Splash: {targetColor.name}!
          </span>
          <span className={shared.hudPill}>🌈 Score: {score}</span>
        </div>
        <button
          type="button"
          className={shared.secondaryBtn}
          onClick={() => {
            setSplashes([]);
            setScore(0);
            setTargetIdx(0);
          }}
        >
          Clear Canvas
        </button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {GULAL.map((g) => (
          <button
            key={g.hex}
            type="button"
            onClick={() => {
              setSelectedColor(g.hex);
              gameSfx.click();
            }}
            style={{
              padding: "9px 16px",
              borderRadius: 999,
              background: g.hex,
              color: g.hex === "#facc15" ? "#111" : "#fff",
              border: selectedColor === g.hex ? "3px solid #2d0a38" : "2px solid transparent",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {g.name}
          </button>
        ))}
      </div>

      <div
        onPointerDown={throwGulal}
        style={{
          position: "relative",
          width: "100%",
          height: 360,
          borderRadius: 24,
          background: "#fffdf9",
          border: "3px dashed rgba(219,39,119,0.28)",
          overflow: "hidden",
          cursor: "crosshair",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {splashes.length === 0 && (
          <span style={{ fontWeight: 700, color: "#9c1c6b", fontSize: "1.05rem", pointerEvents: "none" }}>
            Tap anywhere to throw colorful gulal powder bursts! 🎉
          </span>
        )}
        {splashes.map((s) => (
          <motion.div
            key={s.id}
            initial={{ scale: 0.2, opacity: 0.95 }}
            animate={{ scale: 1.05, opacity: 0.78 }}
            transition={{ duration: 0.28 }}
            style={{
              position: "absolute",
              left: `${s.x}%`,
              top: `${s.y}%`,
              transform: "translate(-50%, -50%)",
              width: s.size,
              height: s.size,
              borderRadius: "48% 52% 62% 38% / 55% 40% 60% 45%",
              background: s.color,
              filter: "blur(3px)",
              pointerEvents: "none",
            }}
          />
        ))}
      </div>
    </div>
  );
}
