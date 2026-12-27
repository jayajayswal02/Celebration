"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const BABIES = [
  { name: "Aunt Maya", emoji: "👶🎀", bg: "#fce7f3", clue1: "First word was 'Cookie!'", clue2: "Refused to sleep without yellow rubber duck" },
  { name: "Uncle Vikram", emoji: "👶🕶️", bg: "#e0f2fe", clue1: "Always wore oversized sunglasses", clue2: "Once ate an entire mango skin and all" },
  { name: "Cousin Rhea", emoji: "👶🎸", bg: "#fef3c7", clue1: "Banged spoons on pots like drums", clue2: "Danced every time the doorbell rang" },
  { name: "Bestie Sam", emoji: "👶🚀", bg: "#dcfce7", clue1: "Stacked pillows into a spaceship", clue2: "Favorite bedtime story was dinosaurs" },
];

export default function GuessTheBabyPhoto({ onFinish }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [blur, setBlur] = useState(18);
  const [cluesOpen, setCluesOpen] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);

  const baby = BABIES[idx % BABIES.length];

  function unblurMore() {
    setBlur((b) => Math.max(0, b - 6));
    gameSfx.click();
  }

  function guess(name: string) {
    if (feedback) return;
    if (name === baby.name) {
      const gained = Math.max(60, 220 - (18 - blur) * 6 - cluesOpen * 35);
      setScore((s) => s + gained);
      gameSfx.correct();
      setFeedback(`Correct! That adorable face is ${baby.name}! +${gained} pts`);
      setBlur(0);
    } else {
      gameSfx.wrong();
      setFeedback(`Not quite! That baby photo is ${baby.name}.`);
      setBlur(0);
    }
    setTimeout(() => {
      setFeedback(null);
      if (idx + 1 >= BABIES.length) {
        setDone(true);
        gameSfx.fanfare();
        triggerConfetti(["#a21caf", "#facc15", "#ff80ab"]);
        onFinish(score + (name === baby.name ? 120 : 0), { completed: true });
      } else {
        setIdx((i) => i + 1);
        setBlur(18);
        setCluesOpen(0);
        setCustomPhoto(null);
      }
    }, 1050);
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Photo {idx + 1} / {BABIES.length}</span>
          <span className={shared.hudPill}>🏆 Score: {score}</span>
        </div>
        <label className={shared.secondaryBtn} style={{ cursor: "pointer" }}>
          📸 Try Real Party Photo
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
                  setBlur(18);
                }
              };
              r.readAsDataURL(f);
            }}
          />
        </label>
      </div>

      {done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>👶🏆</div>
          <h3 className={shared.resultTitle}>Baby Album Champion!</h3>
          <div className={shared.resultScore}>{score} pts</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setIdx(0);
              setScore(0);
              setBlur(18);
              setCluesOpen(0);
              setDone(false);
            }}
          >
            Play Again
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 240,
              height: 240,
              borderRadius: 24,
              background: "#fff",
              padding: 14,
              boxShadow: "0 16px 34px rgba(162,28,175,0.16)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: 14,
                background: baby.bg,
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "4.4rem",
                filter: `blur(${blur}px)`,
                transition: "filter 0.3s ease",
              }}
            >
              {customPhoto ? (
                <img src={customPhoto} alt="Mystery baby" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                baby.emoji
              )}
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
            <button type="button" className={shared.secondaryBtn} onClick={unblurMore} disabled={blur === 0}>
              🔍 Unblur More (Blur: {blur}px)
            </button>
            <button type="button" className={shared.secondaryBtn} onClick={() => setCluesOpen((c) => Math.min(2, c + 1))} disabled={cluesOpen >= 2}>
              💡 Reveal Clue ({cluesOpen}/2)
            </button>
          </div>

          {cluesOpen > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "center" }}>
              <span className={shared.hudPill}>Clue 1: {baby.clue1}</span>
              {cluesOpen >= 2 && <span className={shared.hudPill}>Clue 2: {baby.clue2}</span>}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, width: "100%", maxWidth: 560 }}>
            {BABIES.map((b) => (
              <button
                key={b.name}
                type="button"
                onClick={() => guess(b.name)}
                style={{ padding: 14, borderRadius: 14, border: "2px solid rgba(162,28,175,0.22)", background: "#fff", fontWeight: 800, color: "#4c0e5e", cursor: "pointer" }}
              >
                {b.name}
              </button>
            ))}
          </div>

          {feedback && (
            <div className={feedback.startsWith("Correct") ? shared.feedbackGood : shared.feedbackWarn}>
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
