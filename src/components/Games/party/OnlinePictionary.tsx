"use client";

import React, { useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const DOODLES = [
  { word: "CUPCAKE", hint: "Sweet frosted party treat", paths: ["M130,170 L270,170 L248,255 H152 Z", "M122,170 Q160,95 200,112 Q240,95 278,170 Z", "M200,104 m-12,0 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0"] },
  { word: "BALLOON", hint: "Floats up at every birthday", paths: ["M200,45 C140,45 128,135 200,185 C272,135 260,45 200,45 Z", "M200,185 Q182,215 212,240 Q190,262 204,280"] },
  { word: "CROWN", hint: "Worn by royalty & birthday stars", paths: ["M110,220 L125,110 L170,160 L200,85 L230,160 L275,110 L290,220 Z", "M110,220 H290"] },
  { word: "UMBRELLA", hint: "Protects from rainy days", paths: ["M95,165 A105,85 0 0,1 305,165 Z", "M200,165 V252 A18,18 0 0,1 164,252"] },
  { word: "ROCKET", hint: "Blasts off to outer space", paths: ["M165,195 Q200,60 235,195 Z", "M165,165 L125,220 L165,195", "M235,165 L275,220 L235,195", "M200,145 m-16,0 a16,16 0 1,0 32,0 a16,16 0 1,0 -32,0"] },
];

export default function OnlinePictionary({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("online-pictionary");
  const [mode, setMode] = useState<"guess" | "draw">("guess");
  const [idx, setIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(40);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [drawColor, setDrawColor] = useState("#6d28d9");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const item = DOODLES[idx % DOODLES.length];

  useEffect(() => {
    if (mode !== "guess") return;
    setProgress(0);
    setTimeLeft(40);
    const interval = setInterval(() => {
      setProgress((p) => Math.min(100, p + 4));
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 850);
    return () => clearInterval(interval);
  }, [idx, mode]);

  function checkGuess() {
    const clean = guess.trim().toUpperCase();
    if (!clean) return;
    if (clean === item.word) {
      const gained = 100 + timeLeft * 3;
      setScore((s) => s + gained);
      gameSfx.correct();
      triggerConfetti(["#6d28d9", "#f59e0b", "#ec4899"]);
      setFeedback(`Spot on! It was ${item.word}! +${gained} pts`);
      onFinish(score + gained, { completed: true });
      if (mp.room) void mp.updateScore(gained);
      setGuess("");
      setTimeout(() => {
        setFeedback(null);
        setIdx((i) => i + 1);
      }, 900);
    } else {
      gameSfx.wrong();
      setFeedback(`Nope! Try again — Hint: ${item.hint}`);
    }
  }

  function strokeCanvas(clientX: number, clientY: number, isMove: boolean) {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    const y = ((clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    if (!isMove) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  const revealedHint = item.word
    .split("")
    .map((ch, i) => (i === 0 || (timeLeft < 24 && i === item.word.length - 1) ? ch : "_"))
    .join(" ");

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="online-pictionary" gameTitle="Online Pictionary" mp={mp} />

      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          <button type="button" className={`${shared.tabBtn} ${mode === "guess" ? shared.tabBtnActive : ""}`} onClick={() => setMode("guess")}>
            👀 Live Auto-Doodle Guess
          </button>
          <button type="button" className={`${shared.tabBtn} ${mode === "draw" ? shared.tabBtnActive : ""}`} onClick={() => setMode("draw")}>
            🖌️ Artist Draw Pad
          </button>
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🏆 Score: {score}</span>
          {mode === "guess" && <span className={shared.hudPill}>⏱ {timeLeft}s</span>}
        </div>
      </div>

      {mode === "guess" ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: "min(460px, 100%)",
              background: "#fff",
              border: "2.5px solid rgba(109,40,217,0.22)",
              borderRadius: 20,
              overflow: "hidden",
            }}
          >
            <svg viewBox="0 0 400 300" style={{ width: "100%", display: "block" }}>
              {item.paths.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke="#6d28d9"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  strokeDasharray="100"
                  strokeDashoffset={Math.max(0, 100 - Math.max(0, progress * 1.4 - i * 18))}
                  style={{ transition: "stroke-dashoffset 0.5s linear" }}
                />
              ))}
            </svg>
          </div>
          <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "1.4rem", letterSpacing: "0.2em", fontWeight: 800, color: "#4c1d95" }}>
            {revealedHint}
          </div>
          <div style={{ display: "flex", gap: 8, width: "min(460px, 100%)" }}>
            <input
              className={shared.inputField}
              placeholder="Type your guess..."
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && checkGuess()}
            />
            <button type="button" className={shared.primaryBtn} onClick={checkGuess}>
              Guess!
            </button>
          </div>
          {feedback && (
            <div className={feedback.startsWith("Spot") ? shared.feedbackGood : shared.feedbackWarn}>
              {feedback}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
          <div className={shared.hudPill} style={{ fontSize: "1rem" }}>
            Secret Word to Draw: <strong>{item.word}</strong>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {["#6d28d9", "#e11d48", "#0284c7", "#16a34a", "#f59e0b", "#111827", "#ffffff"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDrawColor(c)}
                style={{ width: 30, height: 30, borderRadius: "50%", background: c, border: drawColor === c ? "3px solid #4c0e5e" : "1px solid #ccc", cursor: "pointer" }}
              />
            ))}
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => {
                const ctx = canvasRef.current?.getContext("2d");
                if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
              }}
            >
              Clear
            </button>
            <button type="button" className={shared.secondaryBtn} onClick={() => setIdx((i) => i + 1)}>
              Next Word →
            </button>
          </div>
          <div className={shared.canvasBox} style={{ maxWidth: 640 }}>
            <canvas
              ref={canvasRef}
              width={640}
              height={340}
              onPointerDown={(e) => {
                drawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                strokeCanvas(e.clientX, e.clientY, false);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                strokeCanvas(e.clientX, e.clientY, true);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
