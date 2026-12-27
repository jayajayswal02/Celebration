"use client";

import React, { useEffect, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const ICONS = ["💍", "💐", "🎂", "🥂", "💌", "🕊️"];

export default function WeddingMemoryQuiz({ onFinish }: GameProps) {
  const [deck, setDeck] = useState<string[]>(() => [...ICONS, ...ICONS].sort(() => Math.random() - 0.5));
  const [peek, setPeek] = useState(true);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setPeek(false), 2600);
    return () => clearTimeout(t);
  }, [deck]);

  function reset() {
    setDeck([...ICONS, ...ICONS].sort(() => Math.random() - 0.5));
    setPeek(true);
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setDone(false);
  }

  function clickCard(idx: number) {
    if (peek || done || flipped.includes(idx) || matched.includes(idx) || flipped.length >= 2) return;
    gameSfx.click();
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next;
      if (deck[a] === deck[b]) {
        gameSfx.correct();
        const nextMatched = [...matched, a, b];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === deck.length) {
          setDone(true);
          const score = Math.max(150, 800 - moves * 25);
          gameSfx.fanfare();
          triggerConfetti(["#7e22ce", "#e5bc5b", "#ff80ab"]);
          onFinish(score, { completed: true });
        }
      } else {
        setTimeout(() => {
          gameSfx.wrong();
          setFlipped([]);
        }, 650);
      }
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Pairs: {matched.length / 2} / {ICONS.length}</span>
          <span className={shared.hudPill}>Moves: {moves}</span>
          {peek && <span className={shared.hudPill} style={{ background: "#fef3c7", color: "#92400e" }}>👀 Memorize the Cards!</span>}
        </div>
        <button type="button" className={shared.secondaryBtn} onClick={reset}>
          🔀 New Deal
        </button>
      </div>

      {done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>💐✨</div>
          <h3 className={shared.resultTitle}>Every Wedding Pair Matched!</h3>
          <div className={shared.resultScore}>{Math.max(150, 800 - moves * 25)} pts</div>
          <p className={shared.resultSub}>Completed in just {moves} moves!</p>
          <button type="button" className={shared.primaryBtn} onClick={reset}>
            Play Again
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(64px, 110px))", gap: 12, justifyContent: "center" }}>
          {deck.map((emoji, idx) => {
            const show = peek || flipped.includes(idx) || matched.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => clickCard(idx)}
                style={{
                  aspectRatio: "1 / 1",
                  borderRadius: 18,
                  border: matched.includes(idx) ? "2.5px solid #15803d" : "2px solid #e5bc5b",
                  background: show ? "#fff" : "linear-gradient(135deg, #6e1c85, #b31d6b)",
                  color: "#fff",
                  fontSize: "2.2rem",
                  cursor: show ? "default" : "pointer",
                  boxShadow: "0 10px 20px rgba(76,14,94,0.12)",
                }}
              >
                {show ? emoji : "✨"}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
