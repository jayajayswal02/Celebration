"use client";

import React, { useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const LETTERS = [
  { letter: "A", word: "Apple", emoji: "🍎", decoys: ["🐻", "🚀", "🎈"] },
  { letter: "B", word: "Balloon", emoji: "🎈", decoys: ["🍎", "🐱", "☀️"] },
  { letter: "C", word: "Cake", emoji: "🎂", decoys: ["🦁", "🌙", "🐸"] },
  { letter: "D", word: "Dino", emoji: "🦕", decoys: ["🍇", "⭐", "🎸"] },
  { letter: "E", word: "Elephant", emoji: "🐘", decoys: ["🍪", "🌈", "🐝"] },
  { letter: "F", word: "Frog", emoji: "🐸", decoys: ["👑", "🍩", "🚗"] },
  { letter: "G", word: "Gift", emoji: "🎁", decoys: ["🐢", "🍕", "🌙"] },
  { letter: "H", word: "Heart", emoji: "❤️", decoys: ["🐙", "🥦", "🚲"] },
];

export default function AlphabetAdventure({ onFinish }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"trace" | "phonics">("trace");
  const [stickers, setStickers] = useState<string[]>([]);
  const [strokeCount, setStrokeCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const current = LETTERS[idx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || phase !== "trace") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f0fdfa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "900 185px Plus Jakarta Sans, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = "#0d9488";
    ctx.lineWidth = 4;
    ctx.strokeText(current.letter, canvas.width / 2, canvas.height / 2 + 8);
    ctx.setLineDash([]);
    setStrokeCount(0);
  }, [current.letter, phase]);

  function drawAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0d9488";
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    setStrokeCount((s) => s + 1);
  }

  function finishTrace() {
    gameSfx.coin();
    setPhase("phonics");
  }

  function pickBubble(emoji: string) {
    if (emoji === current.emoji) {
      gameSfx.correct();
      const nextStickers = stickers.includes(current.letter)
        ? stickers
        : [...stickers, current.letter];
      setStickers(nextStickers);
      setFeedback(`Awesome! ${current.letter} is for ${current.word} ${current.emoji}`);
      onFinish(nextStickers.length * 100, { completed: nextStickers.length >= 4 });
      if (nextStickers.length === LETTERS.length) {
        triggerConfetti(["#0d9488", "#f59e0b", "#ec4899"]);
      }
      setTimeout(() => {
        setFeedback(null);
        setPhase("trace");
        setIdx((i) => (i + 1) % LETTERS.length);
      }, 900);
    } else {
      gameSfx.wrong();
      setFeedback(`Try again! Which picture starts with the "${current.letter}" sound?`);
    }
  }

  const bubbles = [current.emoji, ...current.decoys].sort();

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {LETTERS.map((l, i) => (
            <button
              key={l.letter}
              type="button"
              className={`${shared.tabBtn} ${idx === i ? shared.tabBtnActive : ""}`}
              onClick={() => {
                setIdx(i);
                setPhase("trace");
                setFeedback(null);
              }}
            >
              {l.letter} {stickers.includes(l.letter) ? "⭐" : ""}
            </button>
          ))}
        </div>
        <span className={shared.hudPill}>
          📒 Stickers: {stickers.length} / {LETTERS.length}
        </span>
      </div>

      {phase === "trace" ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <p style={{ fontWeight: 700, color: "#0f766e" }}>
            Trace inside the dotted letter <strong>{current.letter}</strong> with your finger or mouse!
          </p>
          <div className={shared.canvasBox} style={{ maxWidth: 420 }}>
            <canvas
              ref={canvasRef}
              width={420}
              height={260}
              onPointerDown={(e) => {
                drawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                drawAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                drawAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
            />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className={shared.primaryBtn}
              disabled={strokeCount < 14}
              onClick={finishTrace}
            >
              {strokeCount < 14 ? `Keep Tracing (${Math.min(100, Math.round((strokeCount / 14) * 100))}%)` : "✨ Done! Pop Matching Bubble →"}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <h3 style={{ fontSize: "1.5rem", color: "#0f766e" }}>
            Pop the bubble that starts with &ldquo;{current.letter}&rdquo;!
          </h3>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16 }}>
            {bubbles.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => pickBubble(em)}
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: "50%",
                  border: "3px solid #5eead4",
                  background: "radial-gradient(circle at 30% 30%, #ffffff, #ccfbf1)",
                  fontSize: "2.6rem",
                  cursor: "pointer",
                  boxShadow: "0 12px 24px rgba(13,148,136,0.16)",
                }}
              >
                {em}
              </button>
            ))}
          </div>
          {feedback && (
            <div className={feedback.startsWith("Awesome") ? shared.feedbackGood : shared.feedbackWarn}>
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
