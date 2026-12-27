"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const SLOTS = [
  { id: 0, cover: "🌲", hidden: "🎁", name: "Snowy Pine" },
  { id: 1, cover: "⛄", hidden: "🧣", name: "Snowman" },
  { id: 2, cover: "🏠", hidden: "🎁", name: "Cozy Cabin" },
  { id: 3, cover: "🛷", hidden: "🎁", name: "Red Sled" },
  { id: 4, cover: "🪵", hidden: "🍬", name: "Firewood Stack" },
  { id: 5, cover: "🎄", hidden: "🎁", name: "Holiday Tree" },
  { id: 6, cover: "🧤", hidden: "🎁", name: "Mitten Post" },
  { id: 7, cover: "🧦", hidden: "⭐", name: "Stocking Line" },
  { id: 8, cover: "🦌", hidden: "🎁", name: "Reindeer Stable" },
];

export default function ChristmasGiftHunt({ onFinish }: GameProps) {
  const [opened, setOpened] = useState<number[]>([]);
  const [foundGifts, setFoundGifts] = useState<number[]>([]);
  const [bonus, setBonus] = useState(0);
  const [msg, setMsg] = useState("Tap snowy spots around Santa's village to find all 6 wrapped gifts!");

  function peek(slot: typeof SLOTS[0]) {
    if (opened.includes(slot.id)) return;
    const nextOpen = [...opened, slot.id];
    setOpened(nextOpen);
    if (slot.hidden === "🎁") {
      gameSfx.correct();
      const nextGifts = [...foundGifts, slot.id];
      setFoundGifts(nextGifts);
      setMsg(`Found a wrapped gift behind the ${slot.name}!`);
      if (nextGifts.length === 6) {
        gameSfx.fanfare();
        triggerConfetti(["#15803d", "#dc2626", "#facc15", "#ffffff"]);
        onFinish(Math.max(200, 700 - (nextOpen.length - 6) * 50 + bonus), { completed: true });
      }
    } else if (slot.hidden === "🍬" || slot.hidden === "⭐") {
      gameSfx.coin();
      setBonus((b) => b + 75);
      setMsg(`Sweet bonus ${slot.hidden} (+75 pts) hidden at the ${slot.name}!`);
    } else {
      gameSfx.tick();
      setMsg(`Only a cozy ${slot.hidden} behind the ${slot.name} — keep hunting!`);
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🎁 Gifts Found: {foundGifts.length} / 6</span>
          <span className={shared.hudPill}>✨ Bonus: {bonus}</span>
        </div>
        <button
          type="button"
          className={shared.secondaryBtn}
          onClick={() => {
            setOpened([]);
            setFoundGifts([]);
            setBonus(0);
            setMsg("Fresh snowfall! Find all 6 gifts!");
          }}
        >
          ❄️ Reset Village
        </button>
      </div>

      {foundGifts.length === 6 ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🎅🎄🎁</div>
          <h3 className={shared.resultTitle}>Sleigh Loaded! All 6 Gifts Saved!</h3>
          <div className={shared.resultScore}>{Math.max(200, 700 - (opened.length - 6) * 50 + bonus)} pts</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setOpened([]);
              setFoundGifts([]);
              setBonus(0);
            }}
          >
            Hunt Again
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, background: "linear-gradient(180deg, #0c4a6e 0%, #166534 100%)", padding: 20, borderRadius: 24, border: "3px solid #facc15" }}>
          {SLOTS.map((s) => {
            const isOpen = opened.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => peek(s)}
                style={{
                  padding: "22px 10px",
                  borderRadius: 18,
                  border: isOpen && s.hidden === "🎁" ? "2.5px solid #facc15" : "2px solid rgba(255,255,255,0.28)",
                  background: isOpen ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.16)",
                  color: isOpen ? "#166534" : "#fff",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span style={{ fontSize: "2.4rem" }}>{isOpen ? s.hidden : s.cover}</span>
                <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>{s.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className={shared.feedbackGood} style={{ textAlign: "center" }}>{msg}</div>
    </div>
  );
}
