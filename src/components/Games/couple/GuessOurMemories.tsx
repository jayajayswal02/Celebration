"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface MemoryItem {
  id: string;
  order: number;
  emoji: string;
  title: string;
  clue: string;
  tint: string;
  imgUrl?: string;
}

const DEFAULT_MEMORIES: MemoryItem[] = [
  { id: "m1", order: 1, emoji: "☕", title: "First Nervous Coffee", clue: "Two awkward hellos & a spilled napkin", tint: "#fff3e0" },
  { id: "m2", order: 2, emoji: "🌧️", title: "Shared Umbrella Walk", clue: "Caught in the monsoon laughing non-stop", tint: "#e3f2fd" },
  { id: "m3", order: 3, emoji: "📸", title: "First Silly Photo Booth", clue: "Four chaotic frames, zero regrets", tint: "#fce4ec" },
  { id: "m4", order: 4, emoji: "🚗", title: "Midnight Highway Drive", clue: "Windows down, terrible karaoke duet", tint: "#f3e5f5" },
  { id: "m5", order: 5, emoji: "🎂", title: "Surprise Birthday Cake", clue: "Candles relit three times in the wind", tint: "#fff8e1" },
];

export default function GuessOurMemories({ onFinish }: GameProps) {
  const [memories, setMemories] = useState<MemoryItem[]>(DEFAULT_MEMORIES);
  const [pool, setPool] = useState<MemoryItem[]>(() =>
    [...DEFAULT_MEMORIES].sort(() => Math.random() - 0.5)
  );
  const [placed, setPlaced] = useState<MemoryItem[]>([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [newTitle, setNewTitle] = useState("");
  const [newClue, setNewClue] = useState("");
  const [showBuilder, setShowBuilder] = useState(false);

  function addToTimeline(item: MemoryItem) {
    if (checked) return;
    gameSfx.pop();
    setPool((prev) => prev.filter((p) => p.id !== item.id));
    setPlaced((prev) => [...prev, item]);
  }

  function removeFromTimeline(item: MemoryItem) {
    if (checked) return;
    gameSfx.click();
    setPlaced((prev) => prev.filter((p) => p.id !== item.id));
    setPool((prev) => [...prev, item]);
  }

  function checkOrder() {
    let correct = 0;
    placed.forEach((m, idx) => {
      if (m.order === idx + 1) correct++;
    });
    const earned = Math.round((correct / memories.length) * 500);
    setScore(earned);
    setChecked(true);
    if (correct === memories.length) {
      gameSfx.fanfare();
      triggerConfetti(["#7b1fa2", "#f5db8c", "#ff80ab"]);
    } else {
      gameSfx.coin();
    }
    onFinish(earned, { completed: true });
  }

  function shuffleReset(nextList = memories) {
    setMemories(nextList);
    setPool([...nextList].sort(() => Math.random() - 0.5));
    setPlaced([]);
    setChecked(false);
    setScore(0);
  }

  function handleCustomUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !newTitle.trim()) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next: MemoryItem = {
        id: `custom-${Date.now()}`,
        order: memories.length + 1,
        emoji: "🖼️",
        title: newTitle.trim().slice(0, 28),
        clue: newClue.trim().slice(0, 50) || "Special custom moment",
        tint: "#fff1f6",
        imgUrl: typeof reader.result === "string" ? reader.result : undefined,
      };
      const updated = [...memories, next];
      shuffleReset(updated);
      setNewTitle("");
      setNewClue("");
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>📸 Placed: {placed.length} / {memories.length}</span>
          {checked && <span className={shared.hudPill}>🏆 Score: {score} pts</span>}
        </div>
        <div className={shared.hudGroup}>
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => setShowBuilder((v) => !v)}
          >
            {showBuilder ? "Hide Photo Adder" : "+ Add Your Own Memory"}
          </button>
          <button type="button" className={shared.secondaryBtn} onClick={() => shuffleReset()}>
            🔀 Shuffle
          </button>
        </div>
      </div>

      {showBuilder && (
        <div
          style={{
            background: "var(--color-surface-muted)",
            borderRadius: 16,
            padding: 14,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 10,
            alignItems: "center",
          }}
        >
          <input className={shared.inputField} placeholder="Memory title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <input className={shared.inputField} placeholder="Short clue" value={newClue} onChange={(e) => setNewClue(e.target.value)} />
          <label className={shared.secondaryBtn} style={{ cursor: "pointer" }}>
            Upload Photo (Private)
            <input type="file" accept="image/*" onChange={handleCustomUpload} style={{ display: "none" }} />
          </label>
        </div>
      )}

      <div
        style={{
          background: "linear-gradient(180deg, #faf3fb 0%, #f3e6f6 100%)",
          borderRadius: 20,
          padding: "22px 18px",
          border: "1.5px solid rgba(123,31,162,0.18)",
        }}
      >
        <div style={{ fontSize: "0.78rem", fontWeight: 800, color: "#7b1fa2", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
          Timeline Clothesline (Earliest → Latest)
        </div>
        <div
          style={{
            borderTop: "3px dashed #c99636",
            paddingTop: 14,
            display: "grid",
            gridTemplateColumns: `repeat(auto-fit, minmax(145px, 1fr))`,
            gap: 12,
            minHeight: 158,
          }}
        >
          {placed.map((item, idx) => {
            const isRight = item.order === idx + 1;
            return (
              <motion.button
                key={item.id}
                type="button"
                layout
                onClick={() => removeFromTimeline(item)}
                style={{
                  background: "#fff",
                  border: checked
                    ? isRight
                      ? "2.5px solid #15803d"
                      : "2.5px solid #be123c"
                    : "2px solid #fff",
                  borderRadius: 12,
                  padding: "10px 10px 14px",
                  boxShadow: "0 10px 22px rgba(76,14,94,0.12)",
                  transform: `rotate(${idx % 2 === 0 ? -1.5 : 1.5}deg)`,
                  cursor: checked ? "default" : "pointer",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    height: 76,
                    borderRadius: 8,
                    background: item.tint,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "2.1rem",
                    overflow: "hidden",
                    marginBottom: 8,
                  }}
                >
                  {item.imgUrl ? (
                    <img src={item.imgUrl} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    item.emoji
                  )}
                </div>
                <strong style={{ display: "block", fontSize: "0.82rem", color: "#4c0e5e" }}>
                  #{idx + 1} {item.title}
                </strong>
                {checked && (
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: isRight ? "#15803d" : "#be123c" }}>
                    {isRight ? "Spot on!" : `Actual #${item.order}`}
                  </span>
                )}
              </motion.button>
            );
          })}
          {placed.length === 0 && (
            <p style={{ color: "#7c6788", fontSize: "0.9rem", alignSelf: "center" }}>
              Tap Polaroids below in chronological order to clip them onto the string!
            </p>
          )}
        </div>
      </div>

      {pool.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 12 }}>
          {pool.map((item) => (
            <motion.button
              key={item.id}
              type="button"
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => addToTimeline(item)}
              style={{
                background: "#fff",
                border: "1.5px solid rgba(110,28,133,0.16)",
                borderRadius: 14,
                padding: 12,
                boxShadow: "0 6px 16px rgba(76,14,94,0.07)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  height: 70,
                  borderRadius: 8,
                  background: item.tint,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "2rem",
                  overflow: "hidden",
                  marginBottom: 8,
                }}
              >
                {item.imgUrl ? (
                  <img src={item.imgUrl} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  item.emoji
                )}
              </div>
              <strong style={{ display: "block", fontSize: "0.85rem", color: "#4c0e5e" }}>
                {item.title}
              </strong>
              <span style={{ fontSize: "0.74rem", color: "#7c6788" }}>{item.clue}</span>
            </motion.button>
          ))}
        </div>
      )}

      <div style={{ textAlign: "center" }}>
        {!checked && placed.length === memories.length && (
          <button type="button" className={shared.primaryBtn} onClick={checkOrder}>
            ✨ Check Timeline Order
          </button>
        )}
        {checked && (
          <button type="button" className={shared.primaryBtn} onClick={() => shuffleReset()}>
            🔄 Play Again
          </button>
        )}
      </div>
    </div>
  );
}
