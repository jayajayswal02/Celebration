"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const QUESTIONS = [
  { q: "Which flower traditionally represents true love?", options: ["Red Rose", "Sunflower", "Daisy", "Cactus"], ans: 0 },
  { q: "Which city is nicknamed the 'City of Love'?", options: ["Oslo", "Paris", "Dublin", "Zurich"], ans: 1 },
  { q: "What gemstone marks a 60th Diamond Anniversary?", options: ["Ruby", "Sapphire", "Diamond", "Emerald"], ans: 2 },
  { q: "In which country did the tradition of white wedding dresses become famous?", options: ["Britain", "Egypt", "Brazil", "Japan"], ans: 0 },
  { q: "Which fruit is famously dipped in melted chocolate on Valentine's Day?", options: ["Mango", "Strawberry", "Pear", "Kiwi"], ans: 1 },
  { q: "What is the classic 'language of flowers' gift for friendship?", options: ["Yellow Rose", "Black Orchid", "White Lily", "Cactus"], ans: 0 },
  { q: "Which movie features a floating house carried by balloons?", options: ["Up", "Shrek", "Cars", "Frozen"], ans: 0 },
  { q: "How many keys are on a standard grand piano?", options: ["64", "76", "88", "100"], ans: 2 },
];

export default function CoupleQuizBattle({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("couple-quiz-battle");
  const [idx, setIdx] = useState(0);
  const [buzzer, setBuzzer] = useState<1 | 2 | null>(null);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [rope, setRope] = useState(0); // -4 (P1 win) to +4 (P2 win)
  const [msg, setMsg] = useState("Press A (Player 1) or L (Player 2) — or tap your buzzer!");
  const [done, setDone] = useState(false);

  const q = QUESTIONS[idx % QUESTIONS.length];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done || buzzer !== null) return;
      if (e.key.toLowerCase() === "a") {
        setBuzzer(1);
        gameSfx.pop();
        setMsg("Player 1 buzzed in! Choose the answer!");
      } else if (e.key.toLowerCase() === "l") {
        setBuzzer(2);
        gameSfx.pop();
        setMsg("Player 2 buzzed in! Choose the answer!");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [buzzer, done]);

  function buzz(player: 1 | 2) {
    if (done || buzzer !== null) return;
    setBuzzer(player);
    gameSfx.pop();
    setMsg(`Player ${player} buzzed in! Pick fast!`);
  }

  function answer(optIdx: number) {
    if (!buzzer || done) return;
    const ok = optIdx === q.ans;
    const nextScores: [number, number] = [...scores];
    let nextRope = rope;
    if (ok) {
      gameSfx.correct();
      nextScores[buzzer - 1] += 100;
      nextRope = buzzer === 1 ? rope - 1 : rope + 1;
      setMsg(`Correct! Player ${buzzer} tugs the rope! 🎉`);
      if (mp.room) void mp.updateScore(100);
    } else {
      gameSfx.wrong();
      const other = buzzer === 1 ? 2 : 1;
      nextScores[other - 1] += 50;
      nextRope = other === 1 ? rope - 1 : rope + 1;
      setMsg(`Oops! Point steals to Player ${other}!`);
    }
    setScores(nextScores);
    setRope(nextRope);

    if (Math.abs(nextRope) >= 4 || idx + 1 >= QUESTIONS.length) {
      setTimeout(() => {
        setDone(true);
        gameSfx.fanfare();
        triggerConfetti(["#c2185b", "#6a1b9a", "#f5db8c"]);
        onFinish(Math.max(nextScores[0], nextScores[1]), { completed: true });
      }, 650);
    } else {
      setTimeout(() => {
        setIdx((i) => i + 1);
        setBuzzer(null);
        setMsg("Next round! Buzz fast — Key A vs Key L!");
      }, 650);
    }
  }

  function restart() {
    setIdx(0);
    setBuzzer(null);
    setScores([0, 0]);
    setRope(0);
    setMsg("Press A (Player 1) or L (Player 2) — or tap your buzzer!");
    setDone(false);
  }

  const ropePercent = ((rope + 4) / 8) * 100;

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="couple-quiz-battle" gameTitle="Couple Quiz Battle" mp={mp} />

      <div
        style={{
          background: "#faf3f8",
          borderRadius: 18,
          padding: 16,
          border: "1px solid rgba(110,28,133,0.14)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, marginBottom: 8 }}>
          <span style={{ color: "#c2185b" }}>💗 Player 1: {scores[0]} pts (Key A)</span>
          <span style={{ color: "#6a1b9a" }}>Player 2: {scores[1]} pts (Key L) 💜</span>
        </div>
        <div style={{ position: "relative", height: 18, borderRadius: 999, background: "linear-gradient(90deg, #fce4ec, #ede7f6)" }}>
          <motion.div
            animate={{ left: `${ropePercent}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            style={{
              position: "absolute",
              top: "50%",
              transform: "translate(-50%, -50%)",
              width: 30,
              height: 30,
              borderRadius: "50%",
              background: "#f5db8c",
              border: "3px solid #4c0e5e",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "0.95rem",
            }}
          >
            🪢
          </motion.div>
        </div>
      </div>

      {done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>👑⚡</div>
          <h3 className={shared.resultTitle}>
            {scores[0] === scores[1]
              ? "It's a Romantic Tie!"
              : scores[0] > scores[1]
              ? "Player 1 Wins the Rope!"
              : "Player 2 Wins the Rope!"}
          </h3>
          <div className={shared.resultScore}>
            {scores[0]} – {scores[1]}
          </div>
          <button type="button" className={shared.primaryBtn} onClick={restart}>
            Rematch!
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ textAlign: "center", padding: "18px 14px", background: "#fff", borderRadius: 18, border: "2px solid rgba(110,28,133,0.14)" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 800, color: "#9c1c6b" }}>
              ROUND {idx + 1} / {QUESTIONS.length}
            </span>
            <h3 style={{ fontSize: "1.4rem", color: "#4c0e5e", marginTop: 6 }}>{q.q}</h3>
            <p style={{ fontSize: "0.86rem", color: "#7c6788", marginTop: 6 }}>{msg}</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <button
              type="button"
              disabled={buzzer !== null}
              onClick={() => buzz(1)}
              style={{
                padding: "16px",
                borderRadius: 16,
                border: "none",
                background: buzzer === 1 ? "#c2185b" : "#fce4ec",
                color: buzzer === 1 ? "#fff" : "#ad1457",
                fontWeight: 800,
                fontSize: "1.05rem",
                cursor: buzzer ? "default" : "pointer",
              }}
            >
              🔔 P1 BUZZ (A)
            </button>
            <button
              type="button"
              disabled={buzzer !== null}
              onClick={() => buzz(2)}
              style={{
                padding: "16px",
                borderRadius: 16,
                border: "none",
                background: buzzer === 2 ? "#6a1b9a" : "#f3e5f5",
                color: buzzer === 2 ? "#fff" : "#6a1b9a",
                fontWeight: 800,
                fontSize: "1.05rem",
                cursor: buzzer ? "default" : "pointer",
              }}
            >
              🔔 P2 BUZZ (L)
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            {q.options.map((opt, optIdx) => (
              <button
                key={opt}
                type="button"
                disabled={!buzzer}
                onClick={() => answer(optIdx)}
                style={{
                  padding: "14px",
                  borderRadius: 14,
                  border: "1.5px solid rgba(110,28,133,0.18)",
                  background: buzzer ? "#fff" : "#f5f1f7",
                  fontWeight: 700,
                  color: "#2d0a38",
                  cursor: buzzer ? "pointer" : "not-allowed",
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
