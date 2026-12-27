"use client";

import React, { useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const STARTERS = [
  { name: "Mystery Loop", idea: "Could become a snail shell, lollipop, or galaxy swirl!", draw: (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); ctx.arc(320, 170, 56, 0.2, Math.PI * 1.75); ctx.stroke(); } },
  { name: "Wavy Horizon", idea: "Maybe ocean waves, a sleeping dragon's back, or cozy hills!", draw: (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); ctx.moveTo(140, 200); ctx.bezierCurveTo(220, 90, 320, 270, 500, 140); ctx.stroke(); } },
  { name: "Twin Arches", idea: "Turn it into sunglasses, butterfly wings, or a royal crown!", draw: (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); ctx.arc(250, 180, 48, Math.PI, 0); ctx.arc(360, 180, 48, Math.PI, 0); ctx.stroke(); } },
  { name: "Floating Handle", idea: "An umbrella in the wind, a magical cane, or a smiling elephant trunk!", draw: (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); ctx.moveTo(320, 100); ctx.lineTo(320, 230); ctx.arc(294, 230, 26, 0, Math.PI); ctx.stroke(); } },
];

export default function CompleteTheDrawing({ onFinish }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [color, setColor] = useState("#e11d48");
  const [showIdea, setShowIdea] = useState(false);
  const [gallery, setGallery] = useState<Array<{ name: string; url: string }>>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const starter = STARTERS[idx % STARTERS.length];

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fffdf9";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.strokeStyle = "#4c0e5e";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    starter.draw(ctx);
    ctx.restore();
    setShowIdea(false);
  }, [idx, starter]);

  function draw(clientX: number, clientY: number, move: boolean) {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    const y = ((clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    if (!move) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function saveToGallery() {
    const c = canvasRef.current;
    if (!c) return;
    const url = c.toDataURL("image/png");
    const next = [{ name: starter.name, url }, ...gallery];
    setGallery(next);
    gameSfx.fanfare();
    triggerConfetti(["#ad1457", "#f59e0b", "#6366f1"]);
    onFinish(next.length * 100, { completed: true });
    setIdx((i) => i + 1);
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <span className={shared.hudPill}>✏️ Prompt: <strong>{starter.name}</strong></span>
        <div className={shared.hudGroup}>
          <button type="button" className={shared.secondaryBtn} onClick={() => setShowIdea(true)}>
            💡 Reveal Idea
          </button>
          <button type="button" className={shared.primaryBtn} onClick={saveToGallery}>
            Save &amp; Next →
          </button>
        </div>
      </div>

      {showIdea && (
        <div className={shared.feedbackWarn} style={{ textAlign: "center" }}>
          Inspiration: {starter.idea}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        {["#e11d48", "#f59e0b", "#16a34a", "#0284c7", "#7c3aed", "#111827", "#fffdf9"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            style={{ width: 32, height: 32, borderRadius: "50%", background: c, border: color === c ? "3px solid #4c0e5e" : "1.5px solid #ccc", cursor: "pointer" }}
          />
        ))}
      </div>

      <div className={shared.canvasBox} style={{ maxWidth: 640, margin: "0 auto" }}>
        <canvas
          ref={canvasRef}
          width={640}
          height={340}
          onPointerDown={(e) => {
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            draw(e.clientX, e.clientY, false);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            draw(e.clientX, e.clientY, true);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        />
      </div>

      {gallery.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
          {gallery.map((g, i) => (
            <div key={i} style={{ background: "#fff", border: "1px solid rgba(110,28,133,0.14)", borderRadius: 12, padding: 6 }}>
              <img src={g.url} alt={g.name} style={{ width: "100%", borderRadius: 8 }} />
              <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#4c0e5e" }}>{g.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
