"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface Topping {
  id: number;
  emoji: string;
  x: number;
  y: number;
}

const TOPPINGS = ["🍓", "🍒", "✨", "🍫", "🌸", "🧁", "🍬", "🌟", "👑", "🦄"];
const FROSTINGS = [
  { name: "Berry Pink", color: "#f9a8d4", drip: "#db2777" },
  { name: "Vanilla Cream", color: "#fef3c7", drip: "#f59e0b" },
  { name: "Chocolate", color: "#d6b892", drip: "#5c3317" },
  { name: "Lavender", color: "#e9d5ff", drip: "#7e22ce" },
];

export default function CakeDecorationChallenge({ onFinish }: GameProps) {
  const [tiers, setTiers] = useState(2);
  const [frostIdx, setFrostIdx] = useState(0);
  const [candlesLit, setCandlesLit] = useState(true);
  const [banner, setBanner] = useState("Happy Birthday!");
  const [toppings, setToppings] = useState<Topping[]>([
    { id: 1, emoji: "🍓", x: 40, y: 48 },
    { id: 2, emoji: "🍓", x: 60, y: 48 },
    { id: 3, emoji: "✨", x: 50, y: 36 },
  ]);
  const [wishMade, setWishMade] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragId = useRef<number | null>(null);

  const frost = FROSTINGS[frostIdx];

  function addTopping(emoji: string) {
    const next: Topping = {
      id: Date.now(),
      emoji,
      x: 34 + Math.random() * 32,
      y: 34 + Math.random() * 36,
    };
    setToppings((arr) => [...arr, next]);
    gameSfx.pop();
  }

  function handleMove(clientX: number, clientY: number) {
    if (!dragId.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(12, Math.min(88, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(88, ((clientY - rect.top) / rect.height) * 100));
    setToppings((arr) => arr.map((t) => (t.id === dragId.current ? { ...t, x, y } : t)));
  }

  function blowOut() {
    setCandlesLit(false);
    setWishMade(true);
    gameSfx.fanfare();
    triggerConfetti(["#e11d48", "#f59e0b", "#ec4899", "#8b5cf6", "#facc15"]);
    onFinish(200 + toppings.length * 30 + tiers * 50, { completed: true });
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {[1, 2, 3].map((t) => (
            <button key={t} type="button" className={`${shared.tabBtn} ${tiers === t ? shared.tabBtnActive : ""}`} onClick={() => setTiers(t)}>
              {t} Tier{t > 1 ? "s" : ""}
            </button>
          ))}
          {FROSTINGS.map((f, i) => (
            <button key={f.name} type="button" className={`${shared.tabBtn} ${frostIdx === i ? shared.tabBtnActive : ""}`} onClick={() => setFrostIdx(i)}>
              {f.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={shared.primaryBtn}
          onClick={() => (candlesLit ? blowOut() : (setCandlesLit(true), setWishMade(false)))}
        >
          {candlesLit ? "🌬️ Blow Out Candles!" : "🔥 Relight Candles"}
        </button>
      </div>

      <div
        ref={stageRef}
        onPointerMove={(e) => handleMove(e.clientX, e.clientY)}
        onPointerUp={() => (dragId.current = null)}
        onPointerLeave={() => (dragId.current = null)}
        style={{
          position: "relative",
          width: "min(560px, 100%)",
          height: 360,
          margin: "0 auto",
          borderRadius: 24,
          background: "linear-gradient(180deg, #fff1f6 0%, #fef9ef 78%, #e2e8f0 78%, #cbd5e1 100%)",
          border: "2.5px solid rgba(225,29,72,0.22)",
          overflow: "hidden",
          touchAction: "none",
        }}
      >
        <div style={{ textAlign: "center", paddingTop: 14, fontFamily: "var(--font-serif)", fontWeight: 700, fontSize: "1.35rem", color: "#9f1239" }}>
          {banner}
        </div>

        {/* Cake stack */}
        <div style={{ position: "absolute", left: "50%", bottom: 64, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* Candles */}
          <div style={{ display: "flex", gap: 18, marginBottom: -4, zIndex: 4 }}>
            {[0, 1, 2].map((c) => (
              <div key={c} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                {candlesLit ? (
                  <motion.div
                    animate={{ scale: [1, 1.18, 1], y: [0, -2, 0] }}
                    transition={{ duration: 0.45, repeat: Infinity, delay: c * 0.1 }}
                    style={{ fontSize: "1.35rem", marginBottom: -6 }}
                  >
                    🔥
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0.9, y: 0 }}
                    animate={{ opacity: 0, y: -22 }}
                    transition={{ duration: 1.2 }}
                    style={{ fontSize: "1rem", marginBottom: -4 }}
                  >
                    💨
                  </motion.div>
                )}
                <div style={{ width: 9, height: 34, borderRadius: 4, background: "repeating-linear-gradient(45deg, #fff, #fff 4px, #ec4899 4px, #ec4899 8px)" }} />
              </div>
            ))}
          </div>

          {tiers >= 3 && (
            <div style={{ width: 136, height: 52, borderRadius: "14px 14px 4px 4px", background: frost.color, borderTop: `12px solid ${frost.drip}`, boxShadow: "0 4px 10px rgba(0,0,0,0.08)" }} />
          )}
          {tiers >= 2 && (
            <div style={{ width: 196, height: 64, borderRadius: "14px 14px 4px 4px", background: frost.color, borderTop: `14px solid ${frost.drip}`, boxShadow: "0 4px 10px rgba(0,0,0,0.08)" }} />
          )}
          <div style={{ width: 268, height: 78, borderRadius: "16px 16px 8px 8px", background: frost.color, borderTop: `16px solid ${frost.drip}`, boxShadow: "0 10px 20px rgba(0,0,0,0.12)" }} />
          {/* Cake stand */}
          <div style={{ width: 310, height: 14, borderRadius: 99, background: "#fff", border: "2px solid #e5bc5b" }} />
        </div>

        {/* Draggable toppings */}
        {toppings.map((t) => (
          <button
            key={t.id}
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              dragId.current = t.id;
            }}
            style={{
              position: "absolute",
              left: `${t.x}%`,
              top: `${t.y}%`,
              transform: "translate(-50%, -50%)",
              background: "transparent",
              border: "none",
              fontSize: "1.85rem",
              cursor: "grab",
              zIndex: 6,
            }}
          >
            {t.emoji}
          </button>
        ))}
      </div>

      {wishMade && (
        <div className={shared.feedbackGood} style={{ textAlign: "center" }}>
          ✨ Happy Birthday Wish Sealed! Drag more toppings or relight candles anytime.
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", alignItems: "center" }}>
        <input
          className={shared.inputField}
          style={{ maxWidth: 220 }}
          value={banner}
          onChange={(e) => setBanner(e.target.value)}
          placeholder="Cake topper message"
        />
        {TOPPINGS.map((em) => (
          <button key={em} type="button" className={shared.secondaryBtn} style={{ padding: "7px 11px", fontSize: "1.1rem" }} onClick={() => addTopping(em)}>
            {em}
          </button>
        ))}
        <button type="button" className={shared.secondaryBtn} onClick={() => setToppings([])}>
          Clear Toppings
        </button>
      </div>
    </div>
  );
}
