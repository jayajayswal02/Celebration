"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const SCRATCH_CARDS = [
  { id: "c1", label: "Candlelight Note", emoji: "🕯️", msg: "Every ordinary day feels like magic when I get to share it with you." },
  { id: "c2", label: "Golden Promise", emoji: "💍", msg: "I promise to hold your hand through every adventure, laugh & dream." },
  { id: "c3", label: "Date Surprise", emoji: "🌹", msg: "Redeem this card for a surprise sunset dinner & stargazing night!" },
  { id: "c4", label: "Sweet Hugs", emoji: "🤗", msg: "1,000 unlimited warm hugs, forehead kisses & cozy movie nights." },
  { id: "c5", label: "Forever Us", emoji: "💖", msg: "Out of every timeline in the universe, my heart would pick you." },
];

export default function ScratchToRevealLove({ onFinish }: GameProps) {
  const [cardIdx, setCardIdx] = useState(0);
  const [customMsg, setCustomMsg] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [percent, setPercent] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastSampleRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (hash.startsWith("#note=")) {
      try {
        const text = decodeURIComponent(atob(hash.slice(6)));
        if (text) {
          setCustomMsg(text.slice(0, 140));
          setUseCustom(true);
        }
      } catch {
        // Ignore invalid hash
      }
    }
  }, []);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = "source-over";
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#d8a4b2");
    grad.addColorStop(0.32, "#f3d6a4");
    grad.addColorStop(0.62, "#c98ea9");
    grad.addColorStop(1, "#e5bc5b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Metallic shimmer lines
    for (let i = 0; i < 48; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(156,28,107,0.08)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * 18, 0);
      ctx.lineTo(i * 18 - 100, h);
      ctx.stroke();
    }

    ctx.fillStyle = "#5a126f";
    ctx.font = "700 24px Playfair Display, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("✨ Scratch Here to Reveal Love ✨", w / 2, h / 2 - 8);
    ctx.font = "600 14px Plus Jakarta Sans, sans-serif";
    ctx.fillText("Drag your finger or mouse across the rose-gold foil", w / 2, h / 2 + 22);

    setPercent(0);
    setRevealed(false);
  }, []);

  useEffect(() => {
    paintFoil();
  }, [cardIdx, useCustom, paintFoil]);

  function measureScratch() {
    const now = Date.now();
    if (now - lastSampleRef.current < 110) return;
    lastSampleRef.current = now;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 32) {
      total++;
      if (data[i] < 128) cleared++;
    }
    const pct = total > 0 ? Math.min(100, Math.round((cleared / total) * 100)) : 0;
    setPercent(pct);
    if (pct >= 62 && !revealed) {
      setRevealed(true);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      gameSfx.fanfare();
      triggerConfetti(["#c2185b", "#e5bc5b", "#ff80ab", "#9c1c6b"]);
      onFinish(100 + pct, { completed: true });
    }
  }

  function scratchAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();
    measureScratch();
  }

  const activeCard = SCRATCH_CARDS[cardIdx];
  const hiddenText = useCustom && customMsg.trim() ? customMsg.trim() : activeCard.msg;

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {SCRATCH_CARDS.map((card, i) => (
            <button
              key={card.id}
              type="button"
              className={`${shared.tabBtn} ${!useCustom && cardIdx === i ? shared.tabBtnActive : ""}`}
              onClick={() => {
                setUseCustom(false);
                setCardIdx(i);
              }}
            >
              {card.emoji} {card.label}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>✨ Scratched: {percent}%</span>
          <button type="button" className={shared.secondaryBtn} onClick={paintFoil}>
            Reset Foil
          </button>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          width: "min(580px, 100%)",
          aspectRatio: "16 / 9",
          margin: "0 auto",
          borderRadius: 24,
          overflow: "hidden",
          boxShadow: "0 18px 42px rgba(156,28,107,0.2)",
          border: "3px solid #e5bc5b",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(135deg, #fff1f7 0%, #fef6e4 50%, #f5e6fa 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 28,
            textAlign: "center",
            gap: 10,
          }}
        >
          <span style={{ fontSize: "2.8rem" }}>{useCustom ? "💌" : activeCard.emoji}</span>
          <p
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(1.15rem, 2.6vw, 1.65rem)",
              fontWeight: 700,
              color: "#4c0e5e",
              lineHeight: 1.38,
              maxWidth: 440,
            }}
          >
            &ldquo;{hiddenText}&rdquo;
          </p>
          <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#c2185b", letterSpacing: "0.08em" }}>
            {revealed ? "FULL REVEAL UNLOCKED 💖" : "KEEP SCRATCHING..."}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          onPointerDown={(e) => {
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            cursor: revealed ? "default" : "crosshair",
            touchAction: "none",
          }}
        />
      </div>

      <div
        style={{
          background: "var(--color-surface-muted)",
          borderRadius: 18,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          maxWidth: 580,
          margin: "0 auto",
          width: "100%",
        }}
      >
        <strong style={{ fontSize: "0.88rem", color: "#4c0e5e" }}>
          💌 Hide Your Own Secret Message Under the Foil
        </strong>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            className={shared.inputField}
            style={{ flex: 1, minWidth: 220 }}
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            placeholder="Write a sweet message for someone special..."
            maxLength={140}
          />
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              if (!customMsg.trim()) return;
              setUseCustom(true);
              paintFoil();
            }}
          >
            Hide Note
          </button>
          {customMsg.trim() && (
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => {
                const token = btoa(encodeURIComponent(customMsg.trim()));
                const url = `${window.location.origin}/games/scratch-to-reveal-love#note=${token}`;
                void navigator.clipboard?.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
            >
              {copied ? "Copied!" : "Copy Share Link"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
