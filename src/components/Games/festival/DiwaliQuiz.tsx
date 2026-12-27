"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const DIYAS = [
  { q: "Diwali is famously known as the Festival of...", options: ["Lights", "Kites", "Snow"], ans: 0 },
  { q: "Which colorful floor art welcomes guests during Diwali?", options: ["Origami", "Rangoli", "Mosaics"], ans: 1 },
  { q: "Traditional clay oil lamps lit on Diwali are called?", options: ["Lanterns", "Diyas", "Torches"], ans: 1 },
  { q: "Which beloved round orange sweet is iconic during Diwali?", options: ["Ladoo", "Brownie", "Waffle"], ans: 0 },
  { q: "Diwali typically falls during which Hindu lunar month?", options: ["Kartika", "Chaitra", "Shravana"], ans: 0 },
  { q: "Which goddess of wealth & prosperity is worshipped on Diwali?", options: ["Saraswati", "Lakshmi", "Parvati"], ans: 1 },
  { q: "The day after Diwali celebrates the bond of brothers & sisters — wait, which day is Bhai Dooj?", options: ["5th day", "1st day", "10th day"], ans: 0 },
  { q: "Which flower garland brightens Diwali doorways?", options: ["Marigold", "Cactus", "Tulip"], ans: 0 },
];

export default function DiwaliQuiz({ onFinish }: GameProps) {
  const [lit, setLit] = useState<number[]>([]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const allLit = lit.length === DIYAS.length;

  function answer(optIdx: number) {
    if (activeIdx === null) return;
    const ok = optIdx === DIYAS[activeIdx].ans;
    if (ok) {
      gameSfx.correct();
      const next = lit.includes(activeIdx) ? lit : [...lit, activeIdx];
      setLit(next);
      setFeedback("✨ Diya ignited! Warm golden light fills the rangoli.");
      setActiveIdx(null);
      if (next.length === DIYAS.length) {
        gameSfx.fanfare();
        triggerConfetti(["#f59e0b", "#db2777", "#fde68a", "#7e22ce"]);
        onFinish(800, { completed: true });
      }
    } else {
      gameSfx.wrong();
      setFeedback("Flicker! Try another option to light this diya.");
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <span className={shared.hudPill}>🪔 Diyas Lit: {lit.length} / {DIYAS.length}</span>
        <span className={shared.hudPill}>🏆 Score: {lit.length * 100}</span>
      </div>

      {allLit ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🪔🎆✨</div>
          <h3 className={shared.resultTitle}>Shubh Deepavali! Full Rangoli Glowing!</h3>
          <div className={shared.resultScore}>800 pts</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setLit([]);
              setActiveIdx(null);
              setFeedback(null);
            }}
          >
            Light Diyas Again
          </button>
        </div>
      ) : (
        <div style={{ background: "linear-gradient(155deg, #2e1065 0%, #581c87 65%, #9a3412 100%)", borderRadius: 24, padding: 26, color: "#fff", textAlign: "center" }}>
          <p style={{ color: "#fde68a", fontWeight: 700, marginBottom: 18 }}>
            Tap an unlit diya around the rangoli to spark its question &amp; light it up!
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, maxWidth: 460, margin: "0 auto" }}>
            {DIYAS.map((_, i) => {
              const isOn = lit.includes(i);
              return (
                <motion.button
                  key={i}
                  type="button"
                  whileHover={!isOn ? { scale: 1.08 } : undefined}
                  onClick={() => {
                    if (!isOn) {
                      setActiveIdx(i);
                      setFeedback(null);
                      gameSfx.click();
                    }
                  }}
                  style={{
                    padding: "16px 8px",
                    borderRadius: 18,
                    border: isOn ? "2px solid #facc15" : "2px dashed rgba(255,255,255,0.35)",
                    background: isOn ? "radial-gradient(circle, #fef08a 0%, #ea580c 100%)" : "rgba(255,255,255,0.1)",
                    color: "#fff",
                    cursor: isOn ? "default" : "pointer",
                    fontSize: "2rem",
                  }}
                >
                  {isOn ? "🪔" : "🌑"}
                  <div style={{ fontSize: "0.7rem", fontWeight: 700, marginTop: 4, color: isOn ? "#3b0764" : "#fde68a" }}>
                    {isOn ? "Lit!" : `Diya ${i + 1}`}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {activeIdx !== null && (
            <div style={{ marginTop: 22, background: "#fff", color: "#2d0a38", borderRadius: 18, padding: 18, maxWidth: 520, marginLeft: "auto", marginRight: "auto" }}>
              <h4 style={{ color: "#4c0e5e", fontSize: "1.15rem", marginBottom: 12 }}>
                {DIYAS[activeIdx].q}
              </h4>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                {DIYAS[activeIdx].options.map((opt, oi) => (
                  <button key={opt} type="button" className={shared.secondaryBtn} onClick={() => answer(oi)}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {feedback && (
            <div style={{ marginTop: 14, fontWeight: 700, color: "#fde68a" }}>{feedback}</div>
          )}
        </div>
      )}
    </div>
  );
}
