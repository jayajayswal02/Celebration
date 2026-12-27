"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const REBUSES = [
  { emojis: "🎂 🕯️ 🌬️", category: "Tradition", answer: "MAKE A WISH", hint: "Say it silently before blowing out flames" },
  { emojis: "🎁 🎀 🤫", category: "Party Moment", answer: "SURPRISE GIFT", hint: "Wrapped and hidden until midnight" },
  { emojis: "🎈 🎶 🕺", category: "Event", answer: "DANCE PARTY", hint: "Lights low and speakers loud" },
  { emojis: "📸 😄 ✌️", category: "Corner", answer: "PHOTO BOOTH", hint: "Grab funny props and pose" },
  { emojis: "🧁 🍓 🍫", category: "Dessert", answer: "SWEET TREAT", hint: "Delicious table centerpiece" },
  { emojis: "🥳 🕛 🎉", category: "Time", answer: "MIDNIGHT BASH", hint: "Starts right when the clock hits 12" },
];

export default function BirthdayEmojiQuiz({ onFinish }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [hintOn, setHintOn] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const item = REBUSES[idx % REBUSES.length];

  function check() {
    const clean = input.trim().toUpperCase().replace(/\s+/g, " ");
    if (!clean) return;
    if (clean === item.answer) {
      const gained = 120 + streak * 25 - (hintOn ? 30 : 0);
      setScore((s) => s + gained);
      setStreak((st) => st + 1);
      gameSfx.correct();
      setFeedback(`Decoded! "${item.answer}" +${gained} pts`);
      setTimeout(() => {
        setFeedback(null);
        setInput("");
        setHintOn(false);
        if (idx + 1 >= REBUSES.length) {
          setDone(true);
          gameSfx.fanfare();
          triggerConfetti(["#ca8a04", "#ec4899", "#8b5cf6"]);
          onFinish(score + gained, { completed: true });
        } else {
          setIdx((i) => i + 1);
        }
      }, 750);
    } else {
      gameSfx.wrong();
      setStreak(0);
      setFeedback(`Close! Count the word lengths: ${item.answer.split(" ").map((w) => w.length).join(" - ")}`);
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Rebus {idx + 1} / {REBUSES.length}</span>
          <span className={shared.hudPill}>🔥 Streak: {streak}</span>
          <span className={shared.hudPill}>🏆 {score} pts</span>
        </div>
        <button type="button" className={shared.secondaryBtn} onClick={() => setHintOn(true)}>
          💡 Hint
        </button>
      </div>

      {done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🥳✨</div>
          <h3 className={shared.resultTitle}>Emoji Decoder Genius!</h3>
          <div className={shared.resultScore}>{score} pts</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setIdx(0);
              setScore(0);
              setStreak(0);
              setInput("");
              setDone(false);
            }}
          >
            Play Again
          </button>
        </div>
      ) : (
        <div style={{ background: "#fefce8", border: "2px solid rgba(202,138,4,0.3)", borderRadius: 22, padding: 28, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <span className={shared.hudPill}>{item.category}</span>
          <div style={{ fontSize: "clamp(2.8rem, 8vw, 4.2rem)", letterSpacing: "0.2em" }}>{item.emojis}</div>
          <div style={{ fontFamily: "ui-monospace, monospace", fontWeight: 800, fontSize: "1.15rem", color: "#854d0e", letterSpacing: "0.14em" }}>
            {item.answer.split(" ").map((w) => "_".repeat(w.length)).join("   ")}
          </div>
          {hintOn && <span style={{ fontSize: "0.86rem", fontWeight: 700, color: "#a16207" }}>Hint: {item.hint}</span>}
          <div style={{ display: "flex", gap: 8, width: "min(480px, 100%)" }}>
            <input
              className={shared.inputField}
              placeholder="Type the decoded phrase..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && check()}
            />
            <button type="button" className={shared.primaryBtn} onClick={check}>
              Unlock
            </button>
          </div>
          {feedback && (
            <div className={feedback.startsWith("Decoded") ? shared.feedbackGood : shared.feedbackWarn}>{feedback}</div>
          )}
        </div>
      )}
    </div>
  );
}
