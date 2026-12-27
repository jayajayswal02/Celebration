"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const ITEMS = [
  { id: "cat", label: "Kitty", svg: `<path d="M22,68 Q18,35 30,22 L42,36 Q50,34 58,36 L70,22 Q82,35 78,68 Q78,86 50,86 Q22,86 22,68 Z" fill="#ff9e00"/><circle cx="39" cy="54" r="5" fill="#2d0a38"/><circle cx="61" cy="54" r="5" fill="#2d0a38"/><path d="M45,66 L55,66 L50,72 Z" fill="#ff4d6d"/>` },
  { id: "crown", label: "Crown", svg: `<path d="M12,72 L20,30 L40,52 L50,20 L60,52 L80,30 L88,72 Z" fill="#f59e0b"/><circle cx="20" cy="28" r="5" fill="#ec4899"/><circle cx="50" cy="18" r="6" fill="#00b4d8"/><circle cx="80" cy="28" r="5" fill="#ec4899"/>` },
  { id: "rocket", label: "Rocket", svg: `<path d="M36,74 Q50,10 64,74 Z" fill="#ef4444"/><path d="M36,56 L18,80 L36,74 Z" fill="#f59e0b"/><path d="M64,56 L82,80 L64,74 Z" fill="#f59e0b"/><circle cx="50" cy="48" r="8" fill="#bae6fd"/><path d="M42,74 L50,94 L58,74 Z" fill="#facc15"/>` },
  { id: "umbrella", label: "Umbrella", svg: `<path d="M12,52 A38,34 0 0,1 88,52 Z" fill="#06b6d4"/><path d="M50,52 V82 A8,8 0 0,1 34,82" fill="none" stroke="#4c0e5e" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="16" r="4" fill="#4c0e5e"/>` },
  { id: "tree", label: "Pine Tree", svg: `<rect x="44" y="72" width="12" height="18" fill="#78350f"/><polygon points="50,12 20,46 80,46" fill="#16a34a"/><polygon points="50,28 16,66 84,66" fill="#15803d"/><polygon points="50,44 12,78 88,78" fill="#166534"/>` },
  { id: "heart", label: "Wings Heart", svg: `<path d="M50,82 C20,62 12,38 30,28 C42,22 50,34 50,34 C50,34 58,22 70,28 C88,38 80,62 50,82 Z" fill="#ec4899"/>` },
  { id: "boat", label: "Sailboat", svg: `<path d="M12,68 H88 L74,86 H26 Z" fill="#8b5cf6"/><polygon points="48,18 48,64 16,64" fill="#f59e0b"/><polygon points="52,26 52,64 82,64" fill="#38bdf8"/>` },
  { id: "star", label: "Shooting Star", svg: `<polygon points="50,10 61,38 92,38 66,56 76,86 50,68 24,86 34,56 8,38 39,38" fill="#eab308"/>` },
];

export default function ShadowMatch({ onFinish }: GameProps) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const totalRounds = 8;

  const target = ITEMS[round % ITEMS.length];
  const rotateDeg = round >= 4 ? (round % 2 === 0 ? 22 : -22) : 0;

  const choices = useMemo(() => {
    const others = ITEMS.filter((it) => it.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [target, ...others].sort(() => Math.random() - 0.5);
  }, [target]);

  function pick(itemId: string) {
    if (done || feedback) return;
    if (itemId === target.id) {
      gameSfx.correct();
      const ns = streak + 1;
      const pts = 100 + (ns - 1) * 20;
      setStreak(ns);
      setScore((s) => s + pts);
      setFeedback(`Matched ${target.label}! +${pts} ⭐`);
    } else {
      gameSfx.wrong();
      setStreak(0);
      setFeedback(`Oops! That shadow belonged to ${target.label}.`);
    }

    setTimeout(() => {
      setFeedback(null);
      if (round + 1 >= totalRounds) {
        setDone(true);
        gameSfx.fanfare();
        triggerConfetti(["#558b2f", "#facc15", "#06b6d4"]);
        onFinish(score + (itemId === target.id ? 100 : 0), { completed: true });
      } else {
        setRound((r) => r + 1);
      }
    }, 750);
  }

  function restart() {
    setRound(0);
    setScore(0);
    setStreak(0);
    setFeedback(null);
    setDone(false);
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Round {round + 1} / {totalRounds}</span>
          <span className={shared.hudPill}>🔥 Streak: {streak}</span>
          <span className={shared.hudPill}>⭐ Score: {score}</span>
        </div>
        {rotateDeg !== 0 && (
          <span className={shared.hudPill} style={{ background: "#fef5e7", color: "#b45309" }}>
            🌀 Tricky Rotated Shadow!
          </span>
        )}
      </div>

      {done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🐾🏆</div>
          <h3 className={shared.resultTitle}>Eagle-Eye Champion!</h3>
          <div className={shared.resultScore}>{score} pts</div>
          <button type="button" className={shared.primaryBtn} onClick={restart}>
            Play Again
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 190,
              height: 190,
              borderRadius: 28,
              background: "linear-gradient(135deg, #f2faea, #e8f5e9)",
              border: "3px dashed #558b2f",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
            }}
          >
            <svg
              viewBox="0 0 100 100"
              width="140"
              height="140"
              style={{
                filter: "brightness(0)",
                transform: `rotate(${rotateDeg}deg)`,
                transition: "transform 0.3s ease",
              }}
              dangerouslySetInnerHTML={{ __html: target.svg }}
            />
          </div>

          <p style={{ fontWeight: 700, color: "#33691e" }}>
            Which colorful friend matches this shadow?
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 14, width: "100%", maxWidth: 600 }}>
            {choices.map((c) => (
              <motion.button
                key={c.id}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => pick(c.id)}
                style={{
                  background: "#fff",
                  border: "2px solid rgba(85,139,47,0.22)",
                  borderRadius: 20,
                  padding: 14,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  boxShadow: "0 8px 18px rgba(85,139,47,0.08)",
                }}
              >
                <svg viewBox="0 0 100 100" width="76" height="76" dangerouslySetInnerHTML={{ __html: c.svg }} />
                <span style={{ fontWeight: 700, fontSize: "0.86rem", color: "#2d0a38" }}>{c.label}</span>
              </motion.button>
            ))}
          </div>

          {feedback && (
            <div className={feedback.startsWith("Matched") ? shared.feedbackGood : shared.feedbackWarn}>
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
