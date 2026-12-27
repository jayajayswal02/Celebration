"use client";

import React, { useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const STARTER_PROMPTS = [
  "A cat wearing a birthday crown",
  "Rocket flying into a pizza planet",
  "Dancing pineapple at a wedding",
  "Dinosaur riding a skateboard",
  "Ninja octopus baking cupcakes",
];

type ChainEntry = {
  type: "prompt" | "drawing" | "guess";
  author: string;
  content: string;
};

export default function DrawingTelephone({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("drawing-telephone");
  const [chain, setChain] = useState<ChainEntry[]>([
    { type: "prompt", author: "Prompt Deck", content: STARTER_PROMPTS[0] },
  ]);
  const [step, setStep] = useState<"draw" | "guess" | "reveal">("draw");
  const [guessText, setGuessText] = useState("");
  const [color, setColor] = useState("#4c0e5e");
  const [brush, setBrush] = useState(5);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (step !== "draw") return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
  }, [step, chain.length]);

  function drawPoint(clientX: number, clientY: number, move: boolean) {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    const y = ((clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!move) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function submitDrawing() {
    const c = canvasRef.current;
    if (!c) return;
    const dataUrl = c.toDataURL("image/png");
    const next: ChainEntry[] = [...chain, { type: "drawing", author: `Artist #${Math.ceil(chain.length / 2)}`, content: dataUrl }];
    setChain(next);
    gameSfx.pop();
    if (next.length >= 4) {
      setStep("reveal");
      gameSfx.fanfare();
      triggerConfetti(["#7e22ce", "#e5bc5b", "#ff80ab"]);
      onFinish(350, { completed: true });
    } else {
      setStep("guess");
    }
  }

  function submitGuess() {
    const clean = guessText.trim();
    if (!clean) return;
    setChain((prev) => [...prev, { type: "guess", author: `Guesser #${Math.floor(prev.length / 2)}`, content: clean }]);
    setGuessText("");
    gameSfx.coin();
    setStep("draw");
  }

  function newChain() {
    const nextPrompt = STARTER_PROMPTS[Math.floor(Math.random() * STARTER_PROMPTS.length)];
    setChain([{ type: "prompt", author: "Prompt Deck", content: nextPrompt }]);
    setGuessText("");
    setStep("draw");
  }

  const lastEntry = chain[chain.length - 1];

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="drawing-telephone" gameTitle="Drawing Telephone" mp={mp} />

      <div className={shared.hudRow}>
        <span className={shared.hudPill}>
          📞 Chain Step {chain.length} / 4
        </span>
        <button type="button" className={shared.secondaryBtn} onClick={newChain}>
          🎲 New Prompt
        </button>
      </div>

      {step === "draw" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#f7f0ff", borderRadius: 16, padding: 14, textAlign: "center", border: "1.5px solid rgba(126,34,206,0.2)" }}>
            <span style={{ fontSize: "0.74rem", fontWeight: 800, color: "#7e22ce", letterSpacing: "0.08em" }}>
              SKETCH THIS PHRASE
            </span>
            <h3 style={{ fontSize: "1.35rem", color: "#4c0e5e", marginTop: 4 }}>&ldquo;{lastEntry.content}&rdquo;</h3>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "center" }}>
            {["#4c0e5e", "#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#ffffff"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: c,
                  border: color === c ? "3px solid #4c0e5e" : "1.5px solid #ccc",
                  cursor: "pointer",
                }}
              />
            ))}
            <input type="range" min={2} max={18} value={brush} onChange={(e) => setBrush(Number(e.target.value))} />
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => {
                const ctx = canvasRef.current?.getContext("2d");
                if (ctx && canvasRef.current) {
                  ctx.fillStyle = "#fff";
                  ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                }
              }}
            >
              Clear
            </button>
          </div>

          <div className={shared.canvasBox} style={{ maxWidth: 640, margin: "0 auto" }}>
            <canvas
              ref={canvasRef}
              width={640}
              height={340}
              onPointerDown={(e) => {
                drawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                drawPoint(e.clientX, e.clientY, false);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                drawPoint(e.clientX, e.clientY, true);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
            />
          </div>

          <div style={{ textAlign: "center" }}>
            <button type="button" className={shared.primaryBtn} onClick={submitDrawing}>
              {chain.length >= 3 ? "Submit Final Drawing & Reveal Chain! 🎉" : "Lock Drawing & Pass to Guesser →"}
            </button>
          </div>
        </div>
      )}

      {step === "guess" && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <span className={shared.hudPill}>Pass the device! What did they draw?</span>
          <img
            src={lastEntry.content}
            alt="Sketch to guess"
            style={{ width: "min(560px, 100%)", borderRadius: 18, border: "2px solid rgba(126,34,206,0.22)", background: "#fff" }}
          />
          <div style={{ display: "flex", gap: 8, width: "min(520px, 100%)" }}>
            <input
              className={shared.inputField}
              value={guessText}
              onChange={(e) => setGuessText(e.target.value)}
              placeholder="Describe what you see..."
              onKeyDown={(e) => e.key === "Enter" && submitGuess()}
            />
            <button type="button" className={shared.primaryBtn} onClick={submitGuess}>
              Pass Next →
            </button>
          </div>
        </div>
      )}

      {step === "reveal" && (
        <div className={shared.gameWrap}>
          <div style={{ textAlign: "center" }}>
            <h3 style={{ fontSize: "1.6rem", color: "#4c0e5e" }}>📞 Telephone Chain Reveal!</h3>
            <p style={{ color: "#5e446b", fontSize: "0.92rem" }}>Look how wildly the idea evolved from start to finish:</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            {chain.map((entry, idx) => (
              <div key={idx} style={{ background: "#faf3f8", borderRadius: 16, padding: 12, border: "1.5px solid rgba(126,34,206,0.16)" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#7e22ce" }}>
                  STEP {idx + 1} • {entry.type.toUpperCase()}
                </span>
                {entry.type === "drawing" ? (
                  <img src={entry.content} alt="Step drawing" style={{ width: "100%", borderRadius: 10, marginTop: 6, background: "#fff" }} />
                ) : (
                  <p style={{ fontWeight: 800, color: "#4c0e5e", fontSize: "1.05rem", marginTop: 10 }}>
                    &ldquo;{entry.content}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
          <div style={{ textAlign: "center" }}>
            <button type="button" className={shared.primaryBtn} onClick={newChain}>
              🔄 Play New Chain
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
