"use client";

import React, { useEffect, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const SUSPECTS = [
  { id: "chef", name: "Chef Bella", emoji: "👩‍🍳", hat: true, glasses: false, animal: false, music: false },
  { id: "wiz", name: "Wizard Merlin", emoji: "🧙‍♂️", hat: true, glasses: true, animal: false, music: false },
  { id: "panda", name: "DJ Panda", emoji: "🐼", hat: false, glasses: false, animal: true, music: true },
  { id: "astro", name: "Captain Nova", emoji: "👩‍🚀", hat: true, glasses: true, animal: false, music: false },
  { id: "rock", name: "Roxy Star", emoji: "🧑‍🎤", hat: false, glasses: true, animal: false, music: true },
  { id: "fox", name: "Clever Fox", emoji: "🦊", hat: false, glasses: false, animal: true, music: false },
  { id: "det", name: "Sherlock", emoji: "🕵️", hat: true, glasses: false, animal: false, music: false },
  { id: "owl", name: "Prof. Owl", emoji: "🦉", hat: false, glasses: true, animal: true, music: false },
];

const FOREHEAD_CARDS = [
  "Harry Potter", "Superman", "Popstar", "Pirate Captain", "Dancing Queen",
  "Chef on TV", "Astronaut", "Ninja", "Detective", "Bridezilla", "Time Traveler",
];

export default function WhoAmI({ onFinish }: GameProps) {
  const [mode, setMode] = useState<"detective" | "forehead">("detective");
  const [secretId, setSecretId] = useState(SUSPECTS[0].id);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [asked, setAsked] = useState<Array<{ q: string; a: string }>>([]);
  const [msg, setMsg] = useState<string | null>(null);

  // Forehead mode
  const [cardIdx, setCardIdx] = useState(0);
  const [fhRunning, setFhRunning] = useState(false);
  const [fhTime, setFhTime] = useState(45);
  const [fhScore, setFhScore] = useState(0);

  useEffect(() => {
    setSecretId(SUSPECTS[Math.floor(Math.random() * SUSPECTS.length)].id);
  }, []);

  useEffect(() => {
    if (!fhRunning || fhTime <= 0) return;
    const t = setInterval(() => {
      setFhTime((s) => {
        if (s <= 1) {
          setFhRunning(false);
          gameSfx.fanfare();
          onFinish(fhScore * 50, { completed: true });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [fhRunning, fhScore, fhTime, onFinish]);

  const secret = SUSPECTS.find((s) => s.id === secretId) ?? SUSPECTS[0];

  function askTrait(trait: "hat" | "glasses" | "animal" | "music", label: string) {
    if (asked.some((x) => x.q === label)) return;
    const ans = secret[trait];
    gameSfx.click();
    setAsked((prev) => [...prev, { q: label, a: ans ? "YES ✅" : "NO ❌" }]);
    setEliminated((prev) => {
      const next = new Set(prev);
      SUSPECTS.forEach((s) => {
        if (s[trait] !== ans) next.add(s.id);
      });
      return Array.from(next);
    });
  }

  function guessSuspect(id: string) {
    if (id === secret.id) {
      gameSfx.fanfare();
      triggerConfetti(["#9333ea", "#f59e0b", "#ec4899"]);
      const pts = Math.max(100, 400 - asked.length * 60);
      setMsg(`Solved! It was ${secret.emoji} ${secret.name}! +${pts} pts`);
      onFinish(pts, { completed: true });
    } else {
      gameSfx.wrong();
      setEliminated((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setMsg("Nope! Crossed that suspect off the board.");
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          <button type="button" className={`${shared.tabBtn} ${mode === "detective" ? shared.tabBtnActive : ""}`} onClick={() => setMode("detective")}>
            🔎 Detective Board
          </button>
          <button type="button" className={`${shared.tabBtn} ${mode === "forehead" ? shared.tabBtnActive : ""}`} onClick={() => setMode("forehead")}>
            🙋 Forehead Party Deck
          </button>
        </div>
        {mode === "detective" && (
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => {
              setSecretId(SUSPECTS[Math.floor(Math.random() * SUSPECTS.length)].id);
              setEliminated([]);
              setAsked([]);
              setMsg(null);
            }}
          >
            New Mystery
          </button>
        )}
      </div>

      {mode === "detective" ? (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button type="button" className={shared.secondaryBtn} onClick={() => askTrait("hat", "Wears a hat/helmet?")}>🎩 Wears hat/helmet?</button>
            <button type="button" className={shared.secondaryBtn} onClick={() => askTrait("glasses", "Has eyewear/magic?")}>👓 Glasses/Tech?</button>
            <button type="button" className={shared.secondaryBtn} onClick={() => askTrait("animal", "Is an animal?")}>🐾 Is an animal?</button>
            <button type="button" className={shared.secondaryBtn} onClick={() => askTrait("music", "Loves music?")}>🎵 Loves music?</button>
          </div>

          {asked.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {asked.map((x) => (
                <span key={x.q} className={shared.hudPill}>
                  {x.q} <strong>{x.a}</strong>
                </span>
              ))}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 12 }}>
            {SUSPECTS.map((s) => {
              const out = eliminated.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => guessSuspect(s.id)}
                  style={{
                    padding: "16px 10px",
                    borderRadius: 16,
                    border: "1.5px solid rgba(147,51,234,0.2)",
                    background: out ? "#f3f0f7" : "#fff",
                    opacity: out ? 0.4 : 1,
                    cursor: "pointer",
                    textDecoration: out ? "line-through" : "none",
                  }}
                >
                  <div style={{ fontSize: "2.3rem" }}>{s.emoji}</div>
                  <strong style={{ fontSize: "0.84rem", color: "#4c0e5e" }}>{s.name}</strong>
                </button>
              );
            })}
          </div>

          {msg && (
            <div className={msg.startsWith("Solved") ? shared.feedbackGood : shared.feedbackWarn}>
              {msg}
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            background: "linear-gradient(135deg, #581c87, #be185d)",
            color: "#fff",
            borderRadius: 24,
            padding: 36,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
          }}
        >
          {fhRunning ? (
            <>
              <span className={shared.hudPill}>⏱ {fhTime}s • ✅ Got It: {fhScore}</span>
              <h2 style={{ fontSize: "clamp(2rem, 5vw, 3.2rem)", color: "#fff" }}>
                {FOREHEAD_CARDS[cardIdx % FOREHEAD_CARDS.length]}
              </h2>
              <div style={{ display: "flex", gap: 14 }}>
                <button
                  type="button"
                  className={shared.primaryBtn}
                  style={{ background: "#16a34a" }}
                  onClick={() => {
                    gameSfx.coin();
                    setFhScore((s) => s + 1);
                    setCardIdx((i) => i + 1);
                  }}
                >
                  ✅ Got It!
                </button>
                <button
                  type="button"
                  className={shared.secondaryBtn}
                  onClick={() => {
                    gameSfx.click();
                    setCardIdx((i) => i + 1);
                  }}
                >
                  Skip →
                </button>
              </div>
            </>
          ) : (
            <>
              <span style={{ fontSize: "3rem" }}>🎭</span>
              <h3 style={{ color: "#fff", fontSize: "1.6rem" }}>
                {fhTime === 0 ? `Time Up! You guessed ${fhScore} cards!` : "Hold Screen on Forehead!"}
              </h3>
              <p style={{ opacity: 0.9, maxWidth: 420 }}>
                Friends shout clues without saying the words while you race a 45-second timer!
              </p>
              <button
                type="button"
                className={shared.primaryBtn}
                style={{ background: "#fde68a", color: "#3b0764" }}
                onClick={() => {
                  setFhTime(45);
                  setFhScore(0);
                  setCardIdx(Math.floor(Math.random() * FOREHEAD_CARDS.length));
                  setFhRunning(true);
                }}
              >
                Start 45s Rush
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
