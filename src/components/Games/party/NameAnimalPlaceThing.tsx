"use client";

import React, { useEffect, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const LETTERS = ["A", "B", "C", "D", "F", "G", "L", "M", "P", "R", "S", "T"];
const FIELDS = ["Name", "Animal", "Place", "Thing"] as const;

export default function NameAnimalPlaceThing({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("name-animal-place-thing");
  const [letter, setLetter] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const [answers, setAnswers] = useState<Record<string, string>>({
    Name: "",
    Animal: "",
    Place: "",
    Thing: "",
  });
  const [scored, setScored] = useState(false);
  const [roundScore, setRoundScore] = useState(0);
  const [totalScore, setTotalScore] = useState(0);

  useEffect(() => {
    if (!letter || spinning || scored || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          finishRound();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter, spinning, scored, timeLeft]);

  function spinWheel() {
    setSpinning(true);
    setScored(false);
    setAnswers({ Name: "", Animal: "", Place: "", Thing: "" });
    setTimeLeft(45);
    gameSfx.click();
    let ticks = 0;
    const iv = setInterval(() => {
      setLetter(LETTERS[Math.floor(Math.random() * LETTERS.length)]);
      gameSfx.tick();
      ticks++;
      if (ticks >= 12) {
        clearInterval(iv);
        setSpinning(false);
        gameSfx.unlock();
      }
    }, 90);
  }

  function finishRound() {
    if (scored || !letter) return;
    let pts = 0;
    FIELDS.forEach((f) => {
      const val = answers[f].trim();
      if (val.length >= 2 && val[0].toUpperCase() === letter) {
        pts += val.length >= 6 ? 15 : 10;
      }
    });
    setRoundScore(pts);
    const nextTotal = totalScore + pts;
    setTotalScore(nextTotal);
    setScored(true);
    gameSfx.fanfare();
    if (pts >= 35) triggerConfetti(["#7c3aed", "#f59e0b", "#ec4899"]);
    onFinish(nextTotal, { completed: true });
    if (mp.room) void mp.updateScore(pts);
  }

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="name-animal-place-thing" gameTitle="Name, Animal, Place, Thing" mp={mp} />

      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🎡 Letter: <strong>{letter || "?"}</strong></span>
          <span className={shared.hudPill}>⏱ Fuse: {timeLeft}s</span>
          <span className={shared.hudPill}>🏆 Total: {totalScore}</span>
        </div>
        <button type="button" className={shared.primaryBtn} onClick={spinWheel} disabled={spinning}>
          {spinning ? "Spinning..." : letter ? "🔄 Spin Next Letter" : "🎡 Spin Alphabet Wheel"}
        </button>
      </div>

      {letter && (
        <div style={{ background: "linear-gradient(135deg, #f4f0ff, #fff3f9)", borderRadius: 22, padding: 22, border: "2px solid rgba(124,58,237,0.2)", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ width: 78, height: 78, margin: "0 auto", borderRadius: "50%", background: "linear-gradient(135deg, #7c3aed, #db2777)", color: "#fff", fontSize: "2.4rem", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 24px rgba(124,58,237,0.3)" }}>
              {letter}
            </div>
            <p style={{ fontSize: "0.86rem", color: "#5e446b", marginTop: 8 }}>
              Every word must start with <strong>{letter}</strong> (6+ letters earn +5 rarity bonus!)
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            {FIELDS.map((f) => {
              const val = answers[f].trim();
              const valid = val.length >= 2 && val[0].toUpperCase() === letter;
              return (
                <label key={f} style={{ display: "flex", flexDirection: "column", gap: 5, fontWeight: 700, fontSize: "0.86rem", color: "#4c1d95" }}>
                  <span>
                    {f} {scored && (valid ? `✅ +${val.length >= 6 ? 15 : 10}` : "❌ 0")}
                  </span>
                  <input
                    className={shared.inputField}
                    disabled={scored}
                    value={answers[f]}
                    placeholder={`Starts with ${letter}...`}
                    onChange={(e) => setAnswers((a) => ({ ...a, [f]: e.target.value }))}
                  />
                </label>
              );
            })}
          </div>

          <div style={{ textAlign: "center" }}>
            {!scored ? (
              <button type="button" className={shared.primaryBtn} disabled={spinning} onClick={finishRound}>
                ⚡ Lock Answers &amp; Score Round
              </button>
            ) : (
              <div className={shared.feedbackGood}>
                Round Score: +{roundScore} pts! Click &ldquo;Spin Next Letter&rdquo; to keep the streak rolling.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
