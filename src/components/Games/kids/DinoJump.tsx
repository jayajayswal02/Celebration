"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
  bestScore: number;
}

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "cactus" | "gift" | "bird";
}

interface StarItem {
  x: number;
  y: number;
  collected: boolean;
}

export default function DinoJump({ onFinish, bestScore }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<"ready" | "running" | "over">("ready");
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);

  const stateRef = useRef({
    running: false,
    dinoY: 0,
    vy: 0,
    jumpsLeft: 2,
    ducking: false,
    speed: 5.4,
    frame: 0,
    score: 0,
    stars: 0,
    nextSpawn: 75,
    obstacles: [] as Obstacle[],
    starItems: [] as StarItem[],
    clouds: [
      { x: 120, y: 45, s: 1 },
      { x: 380, y: 72, s: 0.8 },
      { x: 650, y: 38, s: 1.15 },
    ],
  });

  const groundY = 235;
  const dinoX = 76;

  const startRun = useCallback(() => {
    stateRef.current = {
      running: true,
      dinoY: 0,
      vy: 0,
      jumpsLeft: 2,
      ducking: false,
      speed: 5.6,
      frame: 0,
      score: 0,
      stars: 0,
      nextSpawn: 70,
      obstacles: [],
      starItems: [],
      clouds: [
        { x: 140, y: 48, s: 1 },
        { x: 420, y: 72, s: 0.82 },
        { x: 690, y: 42, s: 1.1 },
      ],
    };
    setScore(0);
    setStars(0);
    setStatus("running");
    gameSfx.click();
  }, []);

  const jump = useCallback(() => {
    const s = stateRef.current;
    if (!s.running) {
      startRun();
      return;
    }
    if (s.jumpsLeft > 0) {
      s.vy = s.jumpsLeft === 2 ? -12.8 : -11.2;
      s.jumpsLeft -= 1;
      gameSfx.jump();
    }
  }, [startRun]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        jump();
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        stateRef.current.ducking = true;
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        stateRef.current.ducking = false;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [jump]);

  useEffect(() => {
    let rafId = 0;

    const loop = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;
      const s = stateRef.current;

      // Sky gradient shifts gently day -> sunset -> twilight based on score
      const cycle = Math.floor(s.score / 250) % 3;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      if (cycle === 0) {
        skyGrad.addColorStop(0, "#e0f7fa");
        skyGrad.addColorStop(1, "#fff8e1");
      } else if (cycle === 1) {
        skyGrad.addColorStop(0, "#ffe0b2");
        skyGrad.addColorStop(1, "#f8bbd0");
      } else {
        skyGrad.addColorStop(0, "#2b194d");
        skyGrad.addColorStop(1, "#6a1b9a");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Sun / Moon
      ctx.fillStyle = cycle === 2 ? "#fff5c2" : "#ffca28";
      ctx.beginPath();
      ctx.arc(W - 95, 58, 26, 0, Math.PI * 2);
      ctx.fill();

      // Clouds
      ctx.fillStyle = cycle === 2 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.82)";
      for (const c of s.clouds) {
        if (s.running) c.x -= s.speed * 0.22;
        if (c.x < -80) c.x = W + 60;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 16 * c.s, 0, Math.PI * 2);
        ctx.arc(c.x + 18 * c.s, c.y - 6 * c.s, 19 * c.s, 0, Math.PI * 2);
        ctx.arc(c.x + 38 * c.s, c.y, 15 * c.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground
      ctx.fillStyle = cycle === 2 ? "#45276b" : "#8d6e63";
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = cycle === 2 ? "#66bb6a" : "#43a047";
      ctx.fillRect(0, groundY, W, 10);

      if (s.running) {
        s.frame++;
        s.speed = Math.min(12.2, 5.6 + s.score / 280);
        s.score += 0.25;
        if (s.frame % 6 === 0) setScore(Math.floor(s.score));

        // Physics
        s.vy += 0.68;
        s.dinoY += s.vy;
        if (s.dinoY >= 0) {
          s.dinoY = 0;
          s.vy = 0;
          s.jumpsLeft = 2;
        }

        // Spawn obstacles
        s.nextSpawn -= 1;
        if (s.nextSpawn <= 0) {
          const roll = Math.random();
          if (roll < 0.28 && s.score > 45) {
            s.obstacles.push({ x: W + 30, y: groundY - 68, w: 42, h: 28, kind: "bird" });
          } else if (roll < 0.65) {
            s.obstacles.push({ x: W + 30, y: groundY - 46, w: 28, h: 46, kind: "cactus" });
          } else {
            s.obstacles.push({ x: W + 30, y: groundY - 36, w: 34, h: 36, kind: "gift" });
          }
          if (Math.random() < 0.55) {
            s.starItems.push({ x: W + 50, y: groundY - 92 - Math.random() * 45, collected: false });
          }
          s.nextSpawn = Math.max(46, Math.round(92 - s.speed * 3.8 + Math.random() * 34));
        }

        // Move & collide
        const dinoH = s.ducking && s.dinoY === 0 ? 30 : 48;
        const dinoW = s.ducking && s.dinoY === 0 ? 48 : 38;
        const dTop = groundY - dinoH + s.dinoY;

        for (const o of s.obstacles) {
          o.x -= s.speed;
          const hit =
            dinoX + dinoW - 8 > o.x + 4 &&
            dinoX + 6 < o.x + o.w - 4 &&
            dTop + dinoH - 6 > o.y + 4 &&
            dTop + 6 < o.y + o.h - 4;
          if (hit) {
            s.running = false;
            const final = Math.floor(s.score) + s.stars * 25;
            setScore(Math.floor(s.score));
            setStatus("over");
            gameSfx.wrong();
            onFinish(final, { completed: true });
            if (final > bestScore && final > 100) {
              triggerConfetti(["#43a047", "#ffca28", "#ec4899"]);
            }
          }
        }
        s.obstacles = s.obstacles.filter((o) => o.x + o.w > -20);

        for (const st of s.starItems) {
          st.x -= s.speed;
          if (
            !st.collected &&
            Math.abs(dinoX + 20 - st.x) < 28 &&
            Math.abs(dTop + dinoH / 2 - st.y) < 30
          ) {
            st.collected = true;
            s.stars += 1;
            setStars(s.stars);
            gameSfx.coin();
          }
        }
        s.starItems = s.starItems.filter((st) => !st.collected && st.x > -20);
      }

      // Draw stars
      for (const st of s.starItems) {
        ctx.font = "26px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⭐", st.x, st.y + 9);
      }

      // Draw obstacles
      for (const o of s.obstacles) {
        ctx.textAlign = "center";
        if (o.kind === "cactus") {
          ctx.fillStyle = "#1b5e20";
          ctx.fillRect(o.x + 8, o.y, 12, o.h);
          ctx.fillRect(o.x, o.y + 14, 10, 8);
          ctx.fillRect(o.x + 18, o.y + 10, 10, 8);
        } else if (o.kind === "gift") {
          ctx.font = "34px sans-serif";
          ctx.fillText("🎁", o.x + o.w / 2, o.y + o.h - 4);
        } else {
          ctx.font = "32px sans-serif";
          ctx.fillText("🦇", o.x + o.w / 2, o.y + o.h - 2);
        }
      }

      // Draw dino
      const isDuck = s.ducking && s.dinoY === 0;
      const drawY = groundY - (isDuck ? 30 : 48) + s.dinoY;
      ctx.save();
      ctx.fillStyle = "#2e7d32";
      // body
      ctx.beginPath();
      ctx.roundRect(dinoX, drawY + (isDuck ? 8 : 16), isDuck ? 46 : 30, isDuck ? 18 : 24, 8);
      ctx.fill();
      // head
      ctx.beginPath();
      ctx.roundRect(dinoX + (isDuck ? 26 : 14), drawY + (isDuck ? 0 : 0), 26, 20, 7);
      ctx.fill();
      // eye
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(dinoX + (isDuck ? 42 : 31), drawY + 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(dinoX + (isDuck ? 43 : 32), drawY + 8, 2, 0, Math.PI * 2);
      ctx.fill();
      // party hat!
      ctx.fillStyle = "#ec4899";
      ctx.beginPath();
      ctx.moveTo(dinoX + (isDuck ? 32 : 19), drawY);
      ctx.lineTo(dinoX + (isDuck ? 40 : 27), drawY - 14);
      ctx.lineTo(dinoX + (isDuck ? 48 : 35), drawY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffca28";
      ctx.beginPath();
      ctx.arc(dinoX + (isDuck ? 40 : 27), drawY - 15, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // animated legs
      const step = Math.floor(s.frame / 7) % 2;
      ctx.fillStyle = "#1b5e20";
      ctx.fillRect(dinoX + 6, drawY + (isDuck ? 24 : 38), 7, step === 0 ? 10 : 6);
      ctx.fillRect(dinoX + 19, drawY + (isDuck ? 24 : 38), 7, step === 1 ? 10 : 6);
      ctx.restore();

      // Overlay text when ready/over
      if (!s.running) {
        ctx.fillStyle = "rgba(45,10,56,0.52)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "700 28px Playfair Display, Georgia, serif";
        ctx.fillText(status === "over" ? "Oh no! Bonked! 🦕" : "Tap or Press Space to Run!", W / 2, H / 2 - 12);
        ctx.font = "600 15px Plus Jakarta Sans, sans-serif";
        ctx.fillText(
          status === "over"
            ? `Score: ${Math.floor(s.score) + s.stars * 25} (Stars: ${s.stars}) — Click to Retry`
            : "Double jump enabled! Hold Down Arrow to duck under bats.",
          W / 2,
          H / 2 + 20
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [bestScore, onFinish, status]);

  const totalScore = score + stars * 25;

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🏃 Score: {totalScore}</span>
          <span className={shared.hudPill}>⭐ Stars: {stars}</span>
          <span className={shared.hudPill}>🏆 Best: {Math.max(bestScore, totalScore)}</span>
        </div>
        <div className={shared.hudGroup}>
          <button type="button" className={shared.primaryBtn} onClick={startRun}>
            {status === "running" ? "↻ Restart" : "▶ Start Run"}
          </button>
        </div>
      </div>

      <div className={shared.canvasBox}>
        <canvas
          ref={canvasRef}
          width={760}
          height={290}
          onClick={jump}
          style={{ width: "100%", height: "auto", display: "block", cursor: "pointer" }}
        />
      </div>

      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        <button type="button" className={shared.primaryBtn} onClick={jump}>
          ⬆️ Jump / Double Jump (Space)
        </button>
        <button
          type="button"
          className={shared.secondaryBtn}
          onPointerDown={() => (stateRef.current.ducking = true)}
          onPointerUp={() => (stateRef.current.ducking = false)}
          onPointerLeave={() => (stateRef.current.ducking = false)}
        >
          ⬇️ Hold to Duck (Arrow Down)
        </button>
      </div>
    </div>
  );
}
