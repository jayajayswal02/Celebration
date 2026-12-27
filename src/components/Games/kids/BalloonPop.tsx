"use client";

import React, { useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface Balloon {
  id: number;
  x: number;
  y: number;
  speed: number;
  color: string;
  kind: "normal" | "gold" | "rainbow" | "spike";
  emoji?: string;
}

const COLORS = ["#ff4d6d", "#00b4d8", "#f59e0b", "#8b5cf6", "#10b981"];

export default function BalloonPop({ onFinish }: GameProps) {
  const [running, setRunning] = useState(false);
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(45);
  const [freeze, setFreeze] = useState(false);
  const [done, setDone] = useState(false);
  const idRef = useRef(1);

  function start() {
    setBalloons([]);
    setScore(0);
    setLives(3);
    setTimeLeft(45);
    setFreeze(false);
    setDone(false);
    setRunning(true);
    gameSfx.click();
  }

  useEffect(() => {
    if (!running || done) return;
    const timer = setInterval(() => {
      if (freeze) return;
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          setDone(true);
          gameSfx.fanfare();
          triggerConfetti(["#ff4d6d", "#ffd60a", "#00b4d8"]);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [done, freeze, running]);

  useEffect(() => {
    if (done && score > 0) {
      onFinish(score, { completed: true });
    }
  }, [done, onFinish, score]);

  useEffect(() => {
    if (!running || done) return;
    const spawner = setInterval(() => {
      const roll = Math.random();
      const kind: Balloon["kind"] =
        roll < 0.14 ? "spike" : roll < 0.24 ? "gold" : roll < 0.34 ? "rainbow" : "normal";
      const next: Balloon = {
        id: idRef.current++,
        x: 8 + Math.random() * 82,
        y: 105,
        speed: freeze ? 0.45 : 1.05 + Math.random() * 1.15,
        color:
          kind === "gold"
            ? "#f59e0b"
            : kind === "rainbow"
            ? "linear-gradient(135deg,#ff4d6d,#ffd60a,#00b4d8,#7209b7)"
            : COLORS[Math.floor(Math.random() * COLORS.length)],
        kind,
      };
      setBalloons((prev) => [...prev.slice(-16), next]);
    }, 680);

    const mover = setInterval(() => {
      setBalloons((prev) => {
        const next: Balloon[] = [];
        let escapedNormal = 0;
        for (const b of prev) {
          const ny = b.y - b.speed * (freeze ? 0.4 : 1);
          if (ny < -14) {
            if (b.kind === "normal") escapedNormal++;
          } else {
            next.push({ ...b, y: ny });
          }
        }
        if (escapedNormal > 0) {
          setLives((l) => {
            const left = Math.max(0, l - escapedNormal);
            if (left === 0) {
              setRunning(false);
              setDone(true);
            }
            return left;
          });
        }
        return next;
      });
    }, 50);

    return () => {
      clearInterval(spawner);
      clearInterval(mover);
    };
  }, [done, freeze, running]);

  function popBalloon(b: Balloon) {
    if (!running || done) return;
    if (b.kind === "spike") {
      gameSfx.wrong();
      setLives((l) => {
        const left = Math.max(0, l - 1);
        if (left === 0) {
          setRunning(false);
          setDone(true);
        }
        return left;
      });
      setBalloons((prev) => prev.filter((x) => x.id !== b.id));
      return;
    }

    if (b.kind === "gold") {
      gameSfx.coin();
      setScore((s) => s + 35);
      setFreeze(true);
      setTimeout(() => setFreeze(false), 3000);
      setBalloons((prev) => prev.filter((x) => x.id !== b.id));
      return;
    }

    if (b.kind === "rainbow") {
      gameSfx.unlock();
      setBalloons((prev) => {
        const survivors = prev.filter((x) => x.id !== b.id && x.kind === "spike");
        const poppedCount = prev.length - survivors.length;
        setScore((s) => s + poppedCount * 15);
        return survivors;
      });
      return;
    }

    gameSfx.pop();
    setScore((s) => s + 15);
    setBalloons((prev) => prev.filter((x) => x.id !== b.id));
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🎈 Score: {score}</span>
          <span className={shared.hudPill}>❤️ Lives: {"❤️".repeat(lives) || "0"}</span>
          <span className={shared.hudPill}>⏱ {timeLeft}s</span>
          {freeze && (
            <span className={shared.hudPill} style={{ background: "#fef3c7", color: "#b45309" }}>
              ❄️ Time Frozen!
            </span>
          )}
        </div>
        <button type="button" className={shared.primaryBtn} onClick={start}>
          {running ? "↻ Restart" : "▶ Launch Balloons"}
        </button>
      </div>

      <div
        style={{
          position: "relative",
          width: "100%",
          height: 390,
          borderRadius: 24,
          overflow: "hidden",
          background: freeze
            ? "linear-gradient(180deg, #bae6fd 0%, #e0f2fe 100%)"
            : "linear-gradient(180deg, #c8f1ff 0%, #fdf2f8 75%, #dcfce7 100%)",
          border: "2px solid rgba(229,57,53,0.22)",
          touchAction: "manipulation",
        }}
      >
        {!running && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(45,10,56,0.35)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              zIndex: 10,
              textAlign: "center",
              gap: 10,
              padding: 20,
            }}
          >
            <div style={{ fontSize: "3.2rem" }}>{done ? "🎊🎈" : "🎈"}</div>
            <h3 style={{ fontSize: "1.8rem", color: "#fff" }}>
              {done ? `Popped Score: ${score}!` : "Ready to Pop!"}
            </h3>
            <p style={{ fontSize: "0.92rem", maxWidth: 360 }}>
              Gold = Freeze Time • Rainbow = Pop All! • Avoid Spiky Storm Clouds ⛈️
            </p>
            <button type="button" className={shared.primaryBtn} onClick={start}>
              {done ? "Play Again" : "Start Popping"}
            </button>
          </div>
        )}

        {balloons.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => popBalloon(b)}
            aria-label={`Balloon ${b.kind}`}
            style={{
              position: "absolute",
              left: `${b.x}%`,
              top: `${b.y}%`,
              transform: "translate(-50%, -50%)",
              width: b.kind === "spike" ? 54 : 52,
              height: b.kind === "spike" ? 54 : 62,
              borderRadius: b.kind === "spike" ? "50%" : "50% 50% 48% 48%",
              border: b.kind === "gold" ? "3px solid #fff" : "none",
              background: b.kind === "spike" ? "#3b0764" : b.color,
              boxShadow: "inset -6px -8px 12px rgba(0,0,0,0.16), 0 8px 16px rgba(0,0,0,0.12)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.5rem",
              color: "#fff",
            }}
          >
            {b.kind === "spike" ? "⛈️" : b.kind === "gold" ? "⏱" : b.kind === "rainbow" ? "🌈" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
