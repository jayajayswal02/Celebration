"use client";

import React, { useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface Drop {
  x: number;
  y: number;
  vy: number;
  emoji: string;
  kind: "fruit" | "bug" | "heart";
  pts: number;
}

const FRUITS = [
  { emoji: "🍓", pts: 15 },
  { emoji: "🍎", pts: 10 },
  { emoji: "🥭", pts: 20 },
  { emoji: "🍍", pts: 25 },
  { emoji: "🍇", pts: 15 },
];

export default function FruitCatcher({ onFinish }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [status, setStatus] = useState<"ready" | "running" | "over">("ready");

  const ref = useRef({
    running: false,
    basketX: 350,
    score: 0,
    lives: 3,
    combo: 0,
    spawnTimer: 20,
    drops: [] as Drop[],
  });

  function start() {
    ref.current = {
      running: true,
      basketX: 350,
      score: 0,
      lives: 3,
      combo: 0,
      spawnTimer: 20,
      drops: [],
    };
    setScore(0);
    setLives(3);
    setCombo(0);
    setStatus("running");
    gameSfx.click();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!ref.current.running) return;
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
        ref.current.basketX = Math.max(48, ref.current.basketX - 38);
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        ref.current.basketX = Math.min(652, ref.current.basketX + 38);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const s = ref.current;

      // Orchard sky
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#fef3c7");
      g.addColorStop(0.7, "#dcfce7");
      g.addColorStop(1, "#86efac");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      if (s.running) {
        s.spawnTimer--;
        if (s.spawnTimer <= 0) {
          const roll = Math.random();
          if (roll < 0.16) {
            s.drops.push({ x: 35 + Math.random() * (W - 70), y: -20, vy: 3.1 + Math.random() * 1.4, emoji: "🐞", kind: "bug", pts: 0 });
          } else if (roll < 0.22 && s.lives < 3) {
            s.drops.push({ x: 35 + Math.random() * (W - 70), y: -20, vy: 2.8, emoji: "💖", kind: "heart", pts: 20 });
          } else {
            const f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
            s.drops.push({ x: 35 + Math.random() * (W - 70), y: -20, vy: 2.8 + Math.min(3.5, s.score / 220) + Math.random() * 1.2, emoji: f.emoji, kind: "fruit", pts: f.pts });
          }
          s.spawnTimer = Math.max(18, 40 - Math.floor(s.score / 80));
        }

        const kept: Drop[] = [];
        for (const d of s.drops) {
          d.y += d.vy;
          const caught = d.y > H - 64 && d.y < H - 14 && Math.abs(d.x - s.basketX) < 52;
          if (caught) {
            if (d.kind === "bug") {
              s.lives -= 1;
              s.combo = 0;
              setLives(s.lives);
              setCombo(0);
              gameSfx.wrong();
              if (s.lives <= 0) {
                s.running = false;
                setStatus("over");
                onFinish(s.score, { completed: true });
                if (s.score >= 120) triggerConfetti(["#ef6c00", "#16a34a", "#facc15"]);
              }
            } else if (d.kind === "heart") {
              s.lives = Math.min(3, s.lives + 1);
              s.score += d.pts;
              setLives(s.lives);
              setScore(s.score);
              gameSfx.coin();
            } else {
              s.combo += 1;
              const mult = s.combo >= 5 ? 2 : 1;
              s.score += d.pts * mult;
              setCombo(s.combo);
              setScore(s.score);
              gameSfx.pop();
            }
          } else if (d.y < H + 30) {
            kept.push(d);
          }
        }
        s.drops = kept;
      }

      // Draw drops
      ctx.font = "34px sans-serif";
      ctx.textAlign = "center";
      for (const d of s.drops) {
        ctx.fillText(d.emoji, d.x, d.y);
      }

      // Draw basket
      ctx.fillStyle = s.combo >= 5 ? "#f59e0b" : "#92400e";
      ctx.beginPath();
      ctx.roundRect(s.basketX - 48, H - 52, 96, 36, [6, 6, 20, 20]);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(s.basketX - 52, H - 56, 104, 10);

      if (!s.running) {
        ctx.fillStyle = "rgba(45,10,56,0.45)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#fff";
        ctx.font = "700 28px Playfair Display, Georgia, serif";
        ctx.fillText(status === "over" ? `Basket Full! ${s.score} pts` : "Move Mouse or Touch to Catch!", W / 2, H / 2 - 8);
        ctx.font = "600 15px Plus Jakarta Sans, sans-serif";
        ctx.fillText("5 catches in a row = Golden Fever (2× points)! Avoid 🐞", W / 2, H / 2 + 22);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onFinish, status]);

  function movePointer(clientX: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    ref.current.basketX = Math.max(50, Math.min(canvas.width - 50, x));
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🍓 Score: {score}</span>
          <span className={shared.hudPill}>❤️ {"❤️".repeat(lives) || "0"}</span>
          <span className={shared.hudPill} style={combo >= 5 ? { background: "#fef3c7", color: "#b45309" } : undefined}>
            {combo >= 5 ? `🔥 FEVER 2× (${combo})` : `Combo: ${combo}`}
          </span>
        </div>
        <button type="button" className={shared.primaryBtn} onClick={start}>
          {status === "running" ? "↻ Restart" : "▶ Start Catching"}
        </button>
      </div>

      <div className={shared.canvasBox}>
        <canvas
          ref={canvasRef}
          width={700}
          height={340}
          onPointerMove={(e) => movePointer(e.clientX)}
          onPointerDown={(e) => {
            if (!ref.current.running) start();
            movePointer(e.clientX);
          }}
          style={{ width: "100%", height: "auto", display: "block", cursor: "ew-resize" }}
        />
      </div>
    </div>
  );
}
