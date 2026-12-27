"use client";

import React, { useMemo, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const GUESTS = [
  { id: "g1", emoji: "📸", desc: "Guest holding the vintage camera" },
  { id: "g2", emoji: "🎻", desc: "Musician playing the violin" },
  { id: "g3", emoji: "🥂", desc: "Guest toasting with champagne glasses" },
  { id: "g4", emoji: "💐", desc: "Guest holding the giant flower bouquet" },
  { id: "g5", emoji: "🕶️", desc: "Cool uncle wearing dark sunglasses" },
  { id: "g6", emoji: "🎂", desc: "Server guarding the wedding cake" },
];

const FILLERS = ["🧑", "👩", "🧔", "👱‍♀️", "👵", "👴", "💃", "🕺", "🎩", "👗", "🌸", "🎀", "🕯️", "✨", "🌿", "🍷", "🎵", "🎈"];

export default function FindTheWeddingGuest({ onFinish }: GameProps) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const target = GUESTS[round % GUESTS.length];

  const crowd = useMemo(() => {
    const slots = Array.from({ length: 30 }, (_, i) => ({
      id: `f-${i}`,
      emoji: FILLERS[(i * 7 + round * 3) % FILLERS.length],
      isTarget: false,
    }));
    const pos = (round * 11 + 7) % slots.length;
    slots[pos] = { id: target.id, emoji: target.emoji, isTarget: true };
    return slots;
  }, [round, target.emoji, target.id]);

  function tapGuest(isTarget: boolean) {
    if (isTarget) {
      const gained = hint ? 90 : 150;
      const nextScore = score + gained;
      setScore(nextScore);
      setHint(false);
      gameSfx.correct();
      setFeedback(`Spotted ${target.emoji}! +${gained} pts`);
      setTimeout(() => {
        setFeedback(null);
        if (round + 1 >= GUESTS.length) {
          setDone(true);
          gameSfx.fanfare();
          triggerConfetti(["#8b5cf6", "#e5bc5b", "#ff80ab"]);
          onFinish(nextScore, { completed: true });
        } else {
          setRound((r) => r + 1);
        }
      }, 650);
    } else {
      gameSfx.wrong();
      setFeedback("Not that guest! Check the wanted description closely.");
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Found: {round} / {GUESTS.length}</span>
          <span className={shared.hudPill}>🏆 {score} pts</span>
        </div>
        <button type="button" className={shared.secondaryBtn} onClick={() => setHint(true)}>
          🔦 Spotlight Hint
        </button>
      </div>

      {done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🔍💒</div>
          <h3 className={shared.resultTitle}>All VIP Guests Found!</h3>
          <div className={shared.resultScore}>{score} pts</div>
          <button type="button" className={shared.primaryBtn} onClick={() => { setRound(0); setScore(0); setDone(false); }}>
            Play Again
          </button>
        </div>
      ) : (
        <>
          <div style={{ background: "#f5f1ff", border: "2px solid rgba(139,92,246,0.28)", borderRadius: 16, padding: 14, textAlign: "center" }}>
            <span style={{ fontSize: "0.74rem", fontWeight: 800, color: "#7c3aed" }}>RECEPTION GUEST WANTED</span>
            <h3 style={{ color: "#4c1d95", fontSize: "1.25rem", marginTop: 4 }}>Find the {target.desc}!</h3>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(6, 1fr)",
              gap: 8,
              background: "linear-gradient(135deg, #fbf5e8, #f7eefc)",
              borderRadius: 22,
              padding: 16,
              border: "2px solid rgba(158,107,39,0.22)",
            }}
          >
            {crowd.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => tapGuest(item.isTarget)}
                style={{
                  aspectRatio: "1 / 1",
                  borderRadius: 14,
                  border: hint && item.isTarget ? "3px solid #f59e0b" : "1px solid rgba(110,28,133,0.1)",
                  background: hint && item.isTarget ? "#fef3c7" : "#fff",
                  fontSize: "clamp(1.35rem, 3vw, 2rem)",
                  cursor: "pointer",
                  boxShadow: "0 4px 10px rgba(76,14,94,0.05)",
                }}
              >
                {item.emoji}
              </button>
            ))}
          </div>

          {feedback && <div className={feedback.startsWith("Spotted") ? shared.feedbackGood : shared.feedbackWarn}>{feedback}</div>}
        </>
      )}
    </div>
  );
}
