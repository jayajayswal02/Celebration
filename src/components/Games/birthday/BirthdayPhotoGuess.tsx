"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const MILESTONES = [
  { label: "First Birthday Cake Smash", emoji: "👶🎂", bg: "#fef3c7", fact: "Frosting covered the entire kitchen floor!" },
  { label: "Golden 18th Road Trip", emoji: "🚗🌅", bg: "#e0f2fe", fact: "First sunset drive with loud playlists!" },
  { label: "Surprise Rooftop 25th", emoji: "🌃🎉", bg: "#f3e8ff", fact: "Fairy lights, Polaroids & midnight confetti!" },
  { label: "Beachside Birthday Brunch", emoji: "🏖️🥂", bg: "#dcfce7", fact: "Ocean breeze and tropical mango cake!" },
];

export default function BirthdayPhotoGuess({ onFinish }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [openTiles, setOpenTiles] = useState<number[]>([4]);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);

  const milestone = MILESTONES[idx % MILESTONES.length];

  function flipTile(tile: number) {
    if (openTiles.includes(tile)) return;
    gameSfx.click();
    setOpenTiles((prev) => [...prev, tile]);
  }

  function guess(label: string) {
    setOpenTiles([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    if (label === milestone.label) {
      const gained = Math.max(80, 400 - openTiles.length * 35);
      const next = score + gained;
      setScore(next);
      gameSfx.fanfare();
      triggerConfetti(["#db2777", "#f59e0b", "#7c3aed"]);
      setFeedback(`Correct! "${milestone.label}" (+${gained} pts) — ${milestone.fact}`);
      onFinish(next, { completed: true });
    } else {
      gameSfx.wrong();
      setFeedback(`Not quite! That scene was "${milestone.label}".`);
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Scene {idx + 1} / {MILESTONES.length}</span>
          <span className={shared.hudPill}>Tiles Flipped: {openTiles.length} / 9</span>
          <span className={shared.hudPill}>🏆 Score: {score}</span>
        </div>
        <label className={shared.secondaryBtn} style={{ cursor: "pointer" }}>
          Upload Real Photo
          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                if (typeof r.result === "string") {
                  setCustomPhoto(r.result);
                  setOpenTiles([4]);
                }
              };
              r.readAsDataURL(f);
            }}
          />
        </label>
      </div>

      <div style={{ position: "relative", width: 280, height: 280, margin: "0 auto", borderRadius: 22, overflow: "hidden", border: "4px solid #e5bc5b", boxShadow: "0 16px 34px rgba(219,39,119,0.18)" }}>
        <div style={{ position: "absolute", inset: 0, background: milestone.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "4.8rem" }}>
          {customPhoto ? (
            <img src={customPhoto} alt="Hidden birthday memory" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            milestone.emoji
          )}
        </div>
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(3, 1fr)", gap: 2 }}>
          {Array.from({ length: 9 }, (_, i) => {
            const isOpen = openTiles.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => flipTile(i)}
                style={{
                  border: "none",
                  background: isOpen ? "transparent" : "linear-gradient(135deg, #d97706, #db2777)",
                  color: "#fff",
                  fontWeight: 900,
                  fontSize: "1.2rem",
                  cursor: isOpen ? "default" : "pointer",
                  opacity: isOpen ? 0 : 1,
                  transition: "opacity 0.25s ease",
                }}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
        {MILESTONES.map((m) => (
          <button
            key={m.label}
            type="button"
            className={shared.secondaryBtn}
            style={{ padding: "13px 12px" }}
            onClick={() => guess(m.label)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div className={feedback.startsWith("Correct") ? shared.feedbackGood : shared.feedbackWarn}>{feedback}</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setIdx((i) => i + 1);
              setOpenTiles([4]);
              setFeedback(null);
              setCustomPhoto(null);
            }}
          >
            Next Birthday Photo →
          </button>
        </div>
      )}
    </div>
  );
}
