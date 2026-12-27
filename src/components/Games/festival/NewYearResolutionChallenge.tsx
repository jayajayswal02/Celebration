"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const IDEAS = [
  { pillar: "Health", emoji: "💪", text: "Take a joyful 20-minute walk every morning" },
  { pillar: "Travel", emoji: "✈️", text: "Explore one completely new city this year" },
  { pillar: "Joy", emoji: "🎉", text: "Say yes to monthly game nights with friends" },
  { pillar: "Craft", emoji: "🎨", text: "Learn a fun creative skill for 15 min/day" },
  { pillar: "Kindness", emoji: "💛", text: "Send one sincere appreciation text weekly" },
  { pillar: "Growth", emoji: "📚", text: "Finish 6 unforgettable books before December" },
];

export default function NewYearResolutionChallenge({ onFinish }: GameProps) {
  const [board, setBoard] = useState<string[]>([IDEAS[0].text, IDEAS[1].text]);
  const [customGoal, setCustomGoal] = useState("");
  const [spunIdea, setSpunIdea] = useState<(typeof IDEAS)[number] | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [sealed, setSealed] = useState(false);

  function spinIdea() {
    gameSfx.click();
    const pick = IDEAS[Math.floor(Math.random() * IDEAS.length)];
    setSpunIdea(pick);
    if (!board.includes(pick.text) && board.length < 5) {
      setBoard((b) => [...b, pick.text]);
    }
  }

  function addCustom() {
    const clean = customGoal.trim();
    if (!clean || board.length >= 5) return;
    setBoard((b) => [...b, clean]);
    setCustomGoal("");
    gameSfx.pop();
  }

  function launchCountdown() {
    setCountdown(5);
    let current = 5;
    const iv = setInterval(() => {
      current -= 1;
      if (current <= 0) {
        clearInterval(iv);
        setCountdown(null);
        setSealed(true);
        gameSfx.fanfare();
        triggerConfetti(["#4f46e5", "#facc15", "#ec4899", "#06b6d4"]);
        onFinish(board.length * 100, { completed: true });
      } else {
        setCountdown(current);
        gameSfx.tick();
      }
    }, 650);
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <span className={shared.hudPill}>🎆 Goals on Vision Board: {board.length} / 5</span>
        <button type="button" className={shared.secondaryBtn} onClick={spinIdea}>
          🎡 Spin Idea Wheel
        </button>
      </div>

      {countdown !== null ? (
        <div style={{ background: "linear-gradient(135deg, #1e1b4b, #4f46e5)", color: "#fff", borderRadius: 24, padding: 54, textAlign: "center" }}>
          <div style={{ fontSize: "5rem", fontWeight: 900, color: "#fde68a" }}>{countdown}</div>
          <p style={{ fontSize: "1.2rem" }}>Countdown to Your Best Year Yet...</p>
        </div>
      ) : sealed ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🎆🥂✨</div>
          <h3 className={shared.resultTitle}>Happy New Year! Capsule Sealed!</h3>
          <ul style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 6, maxWidth: 440, width: "100%" }}>
            {board.map((g, i) => (
              <li key={i} style={{ background: "#fff", padding: "8px 12px", borderRadius: 10, fontSize: "0.9rem", fontWeight: 700, color: "#312e81" }}>
                ⭐ {g}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setSealed(false);
            }}
          >
            Edit Time Capsule
          </button>
        </div>
      ) : (
        <>
          {spunIdea && (
            <div className={shared.feedbackGood} style={{ textAlign: "center" }}>
              Wheel picked <strong>{spunIdea.pillar} {spunIdea.emoji}</strong>: &ldquo;{spunIdea.text}&rdquo;
            </div>
          )}

          <div style={{ display: "flex", gap: 8, maxWidth: 520 }}>
            <input
              className={shared.inputField}
              placeholder="Write your own resolution..."
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCustom()}
            />
            <button type="button" className={shared.primaryBtn} disabled={board.length >= 5} onClick={addCustom}>
              + Add
            </button>
          </div>

          <div style={{ background: "linear-gradient(135deg, #f1f2ff, #fdf2f8)", borderRadius: 22, padding: 20, border: "2px solid rgba(79,70,229,0.2)", display: "flex", flexDirection: "column", gap: 10 }}>
            <strong style={{ color: "#312e81", fontSize: "0.86rem" }}>YOUR GLOWING VISION BOARD</strong>
            {board.map((g, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "12px 14px", borderRadius: 14, boxShadow: "0 4px 12px rgba(79,70,229,0.08)" }}>
                <span style={{ fontWeight: 700, color: "#312e81" }}>✨ {g}</span>
                <button
                  type="button"
                  onClick={() => setBoard((b) => b.filter((_, idx) => idx !== i))}
                  style={{ border: "none", background: "transparent", cursor: "pointer", color: "#be123c", fontWeight: 800 }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center" }}>
            <button type="button" className={shared.primaryBtn} disabled={board.length === 0} onClick={launchCountdown}>
              🎆 Launch Midnight Countdown &amp; Seal Goals!
            </button>
          </div>
        </>
      )}
    </div>
  );
}
