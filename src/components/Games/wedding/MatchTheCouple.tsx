"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const DECKS = [
  {
    name: "Iconic Duos",
    pairs: [
      { id: "1", left: "Romeo", right: "Juliet" },
      { id: "2", left: "Mickey", right: "Minnie" },
      { id: "3", left: "Beauty", right: "Beast" },
      { id: "4", left: "Cinderella", right: "Prince Charming" },
    ],
  },
  {
    name: "Food Soulmates",
    pairs: [
      { id: "5", left: "Peanut Butter", right: "Jelly" },
      { id: "6", left: "Chai", right: "Samosa" },
      { id: "7", left: "Chips", right: "Salsa" },
      { id: "8", left: "Milk", right: "Cookies" },
    ],
  },
];

export default function MatchTheCouple({ onFinish }: GameProps) {
  const [deckIdx, setDeckIdx] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState("Tap a partner on the left, then their soulmate on the right!");

  const deck = DECKS[deckIdx];
  const rightOrder = [...deck.pairs].reverse();

  function pickRight(id: string) {
    if (!selectedLeft || matchedIds.includes(id)) return;
    if (selectedLeft === id) {
      gameSfx.correct();
      const nextMatched = [...matchedIds, id];
      setMatchedIds(nextMatched);
      const nextScore = score + 100;
      setScore(nextScore);
      setSelectedLeft(null);
      setMsg("Golden match locked! ✨");
      if (nextMatched.length === deck.pairs.length) {
        gameSfx.fanfare();
        triggerConfetti(["#b45309", "#f5db8c", "#c2185b"]);
        onFinish(nextScore, { completed: true });
      }
    } else {
      gameSfx.wrong();
      setSelectedLeft(null);
      setMsg("Oops, those two aren't a pair — try again!");
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {DECKS.map((d, i) => (
            <button
              key={d.name}
              type="button"
              className={`${shared.tabBtn} ${deckIdx === i ? shared.tabBtnActive : ""}`}
              onClick={() => {
                setDeckIdx(i);
                setMatchedIds([]);
                setSelectedLeft(null);
              }}
            >
              {d.name}
            </button>
          ))}
        </div>
        <span className={shared.hudPill}>🏆 {score} pts</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, maxWidth: 620, margin: "0 auto", width: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {deck.pairs.map((p) => {
            const done = matchedIds.includes(p.id);
            const active = selectedLeft === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={done}
                onClick={() => {
                  setSelectedLeft(p.id);
                  gameSfx.click();
                }}
                style={{
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: done ? "2px solid #15803d" : active ? "2.5px solid #b45309" : "1.5px solid rgba(180,83,9,0.25)",
                  background: done ? "#eaf8f1" : active ? "#fef3c7" : "#fff",
                  fontWeight: 800,
                  color: "#4c0e5e",
                  cursor: done ? "default" : "pointer",
                }}
              >
                {done ? "💖 " : ""}{p.left}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {rightOrder.map((p) => {
            const done = matchedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                disabled={done}
                onClick={() => pickRight(p.id)}
                style={{
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: done ? "2px solid #15803d" : "1.5px solid rgba(156,28,107,0.25)",
                  background: done ? "#eaf8f1" : "#fff",
                  fontWeight: 800,
                  color: "#4c0e5e",
                  cursor: done ? "default" : "pointer",
                }}
              >
                {done ? "💍 " : ""}{p.right}
              </button>
            );
          })}
        </div>
      </div>

      <div className={shared.feedbackWarn} style={{ textAlign: "center" }}>
        {matchedIds.length === deck.pairs.length ? "🎉 All couples matched! Switch decks above for more." : msg}
      </div>
    </div>
  );
}
