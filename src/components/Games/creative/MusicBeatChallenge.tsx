"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface Note {
  id: number;
  lane: number;
  y: number;
  hit: boolean;
}

const LANE_KEYS = ["d", "f", "j", "k"];
const LANE_COLORS = ["#ec4899", "#f59e0b", "#06b6d4", "#8b5cf6"];

export default function MusicBeatChallenge({ onFinish }: GameProps) {
  const [bpm, setBpm] = useState(110);
  const [running, setRunning] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judge, setJudge] = useState("");
  const [timeLeft, setTimeLeft] = useState(25);
  const [done, setDone] = useState(false);
  const idRef = useRef(1);

  const hitLane = useCallback((lane: number) => {
    gameSfx.beat(lane);
    setNotes((prev) => {
      const candidates = prev.filter((n) => n.lane === lane && !n.hit && n.y >= 68 && n.y <= 98);
      if (candidates.length === 0) {
        setCombo(0);
        setJudge("Miss");
        return prev;
      }
      const best = candidates.sort((a, b) => Math.abs(a.y - 84) - Math.abs(b.y - 84))[0];
      const diff = Math.abs(best.y - 84);
      const label = diff < 6 ? "PERFECT! ✨" : diff < 11 ? "GREAT!" : "GOOD";
      const pts = diff < 6 ? 100 : diff < 11 ? 70 : 40;
      setScore((s) => s + pts);
      setCombo((c) => c + 1);
      setJudge(label);
      return prev.map((n) => (n.id === best.id ? { ...n, hit: true } : n));
    });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const lane = LANE_KEYS.indexOf(e.key.toLowerCase());
      if (lane !== -1 && running) hitLane(lane);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hitLane, running]);

  useEffect(() => {
    if (!running || done) return;
    const spawnMs = Math.round(60000 / bpm);
    const spawner = setInterval(() => {
      setNotes((prev) => [...prev.slice(-24), { id: idRef.current++, lane: Math.floor(Math.random() * 4), y: 0, hit: false }]);
    }, spawnMs);

    const ticker = setInterval(() => {
      setNotes((prev) =>
        prev
          .map((n) => ({ ...n, y: n.y + 3.1 }))
          .filter((n) => n.y < 108 && !n.hit)
      );
    }, 45);

    const clock = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          setDone(true);
          gameSfx.fanfare();
          triggerConfetti(LANE_COLORS);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      clearInterval(spawner);
      clearInterval(ticker);
      clearInterval(clock);
    };
  }, [bpm, done, running]);

  useEffect(() => {
    if (done) onFinish(score, { completed: true });
  }, [done, onFinish, score]);

  function start() {
    setNotes([]);
    setScore(0);
    setCombo(0);
    setJudge("");
    setTimeLeft(25);
    setDone(false);
    setRunning(true);
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {[
            { label: "Lo-Fi (95)", v: 95 },
            { label: "Disco (110)", v: 110 },
            { label: "Neon (135)", v: 135 },
          ].map((t) => (
            <button
              key={t.v}
              type="button"
              className={`${shared.tabBtn} ${bpm === t.v ? shared.tabBtnActive : ""}`}
              onClick={() => setBpm(t.v)}
              disabled={running}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🎵 {score}</span>
          <span className={shared.hudPill}>🔥 {combo}</span>
          <span className={shared.hudPill}>⏱ {timeLeft}s</span>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          maxWidth: 500,
          width: "100%",
          height: 360,
          margin: "0 auto",
          borderRadius: 22,
          overflow: "hidden",
          background: "linear-gradient(180deg, #1e1b4b, #3b0764)",
          border: "3px solid #f5db8c",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", height: "100%" }}>
          {LANE_COLORS.map((color, lane) => (
            <div key={lane} style={{ borderRight: lane < 3 ? "1px solid rgba(255,255,255,0.12)" : "none", position: "relative" }} />
          ))}
        </div>

        {/* Hit line */}
        <div style={{ position: "absolute", left: 0, right: 0, top: "84%", height: 6, background: "#fde68a", boxShadow: "0 0 14px #fde68a" }} />

        {notes.map((n) => (
          <div
            key={n.id}
            style={{
              position: "absolute",
              left: `${n.lane * 25 + 12.5}%`,
              top: `${n.y}%`,
              transform: "translate(-50%, -50%)",
              width: "18%",
              height: 20,
              borderRadius: 999,
              background: LANE_COLORS[n.lane],
              boxShadow: `0 0 12px ${LANE_COLORS[n.lane]}`,
            }}
          />
        ))}

        {judge && (
          <div style={{ position: "absolute", top: "45%", left: "50%", transform: "translateX(-50%)", color: "#fde68a", fontWeight: 900, fontSize: "1.35rem", textShadow: "0 2px 8px #000" }}>
            {judge}
          </div>
        )}

        {!running && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(30,27,75,0.72)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", gap: 12 }}>
            <div style={{ fontSize: "2.8rem" }}>🎧🎵</div>
            <h3 style={{ color: "#fff", fontSize: "1.5rem" }}>
              {done ? `Final Score: ${score} (${score >= 1200 ? "S Rank" : score >= 700 ? "A Rank" : "B Rank"})` : "Tap D, F, J, K or Pads on the Beat!"}
            </h3>
            <button type="button" className={shared.primaryBtn} onClick={start}>
              {done ? "Play Again" : "▶ Start Track"}
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, maxWidth: 500, margin: "0 auto", width: "100%" }}>
        {LANE_KEYS.map((k, i) => (
          <button
            key={k}
            type="button"
            onPointerDown={() => hitLane(i)}
            style={{
              padding: "16px 8px",
              borderRadius: 16,
              border: "none",
              background: LANE_COLORS[i],
              color: "#fff",
              fontWeight: 900,
              fontSize: "1.1rem",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
