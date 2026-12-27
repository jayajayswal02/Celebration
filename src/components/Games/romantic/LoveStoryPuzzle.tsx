"use client";

import React, { useEffect, useMemo, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface SceneDef {
  id: string;
  name: string;
  emoji: string;
  svg: string;
}

function makeSceneUrl(svgBody: string) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360">${svgBody}</svg>`
  )}`;
}

const SCENES: SceneDef[] = [
  {
    id: "sunset",
    name: "Sunset Pier",
    emoji: "🌅",
    svg: `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7eb3"/><stop offset="0.55" stop-color="#ffaf6b"/><stop offset="1" stop-color="#6e1c85"/></linearGradient></defs><rect width="360" height="360" fill="url(#g)"/><circle cx="180" cy="175" r="56" fill="#fff2a6"/><path d="M0 215 Q90 200 180 215 T360 215 L360 360 L0 360 Z" fill="#4c1568"/><path d="M110 360 L155 215 L205 215 L250 360 Z" fill="#9e5a3c"/><circle cx="168" cy="200" r="14" fill="#2d0a38"/><rect x="156" y="213" width="24" height="32" rx="8" fill="#2d0a38"/><circle cx="194" cy="203" r="12" fill="#2d0a38"/><rect x="184" y="215" width="20" height="30" rx="8" fill="#c2185b"/><path d="M180 122 c-10-12-26 2-12 16l12 10 12-10c14-14-2-28-12-16z" fill="#ff2e6d"/><circle cx="70" cy="70" r="18" fill="#fff" opacity="0.5"/><circle cx="290" cy="95" r="14" fill="#fff" opacity="0.45"/>`,
  },
  {
    id: "picnic",
    name: "Starry Picnic",
    emoji: "🌌",
    svg: `<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0c38"/><stop offset="0.6" stop-color="#5a189a"/><stop offset="1" stop-color="#f72585"/></linearGradient></defs><rect width="360" height="360" fill="url(#n)"/><circle cx="275" cy="72" r="34" fill="#fff3b0"/><circle cx="62" cy="54" r="4" fill="#fff"/><circle cx="120" cy="90" r="3" fill="#fff"/><circle cx="210" cy="48" r="5" fill="#fff"/><circle cx="315" cy="138" r="3" fill="#fff"/><ellipse cx="180" cy="300" rx="220" ry="95" fill="#245c4f"/><rect x="85" y="245" width="190" height="72" rx="12" fill="#ffe5ec"/><path d="M85 268 H275 M85 292 H275 M130 245 V317 M180 245 V317 M230 245 V317" stroke="#f48fb1" stroke-width="6" opacity="0.7"/><circle cx="145" cy="255" r="16" fill="#e5bc5b"/><rect x="196" y="242" width="38" height="28" rx="6" fill="#8d5524"/><text x="180" y="168" font-size="44" text-anchor="middle">💖</text>`,
  },
  {
    id: "cafe",
    name: "Parisian Café",
    emoji: "☕",
    svg: `<defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe0eb"/><stop offset="1" stop-color="#f3d5f7"/></linearGradient></defs><rect width="360" height="360" fill="url(#c)"/><rect y="265" width="360" height="95" fill="#b08968"/><path d="M180 35 L198 155 L220 265 L140 265 L162 155 Z" fill="#6e1c85" opacity="0.8"/><path d="M150 220 Q180 185 210 220" fill="#ffe0eb"/><rect x="52" y="218" width="90" height="60" rx="10" fill="#fff" stroke="#c99636" stroke-width="4"/><circle cx="97" cy="248" r="18" fill="#6f4e37"/><rect x="220" y="218" width="90" height="60" rx="10" fill="#fff" stroke="#c99636" stroke-width="4"/><circle cx="265" cy="248" r="18" fill="#c2185b"/><text x="65" y="110" font-size="42">🥐</text><text x="255" y="110" font-size="42">🌹</text>`,
  },
  {
    id: "boat",
    name: "Moonlit Boat",
    emoji: "🛶",
    svg: `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b2a"/><stop offset="0.55" stop-color="#3a0ca3"/><stop offset="1" stop-color="#b5179e"/></linearGradient></defs><rect width="360" height="360" fill="url(#b)"/><circle cx="180" cy="88" r="42" fill="#ffe89c"/><path d="M0 210 Q90 225 180 210 T360 210 L360 360 L0 360 Z" fill="#1d3557"/><path d="M115 245 Q180 290 245 245 L225 225 L135 225 Z" fill="#e9c46a"/><circle cx="165" cy="202" r="13" fill="#ffccd5"/><circle cx="195" cy="202" r="13" fill="#cdb4db"/><circle cx="70" cy="145" r="12" fill="#ffb703" opacity="0.8"/><circle cx="288" cy="160" r="12" fill="#ffb703" opacity="0.8"/><circle cx="115" cy="120" r="9" fill="#fb8500" opacity="0.85"/><circle cx="245" cy="128" r="10" fill="#fb8500" opacity="0.85"/>`,
  },
];

function createSolvableBoard(size: number): number[] {
  const total = size * size;
  const arr = Array.from({ length: total }, (_, i) => i);
  let empty = total - 1;
  let lastMove = -1;
  for (let step = 0; step < size * size * 18; step++) {
    const row = Math.floor(empty / size);
    const col = empty % size;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(empty - size);
    if (row < size - 1) neighbors.push(empty + size);
    if (col > 0) neighbors.push(empty - 1);
    if (col < size - 1) neighbors.push(empty + 1);
    const filtered = neighbors.filter((n) => n !== lastMove);
    const pick = filtered[Math.floor(Math.random() * filtered.length)] ?? neighbors[0];
    [arr[empty], arr[pick]] = [arr[pick], arr[empty]];
    lastMove = empty;
    empty = pick;
  }
  return arr;
}

export default function LoveStoryPuzzle({ onFinish }: GameProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [size, setSize] = useState(3);
  const [mode, setMode] = useState<"slide" | "swap">("slide");
  const [board, setBoard] = useState<number[]>(() => createSolvableBoard(3));
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [peek, setPeek] = useState(false);
  const [solved, setSolved] = useState(false);

  const scene = SCENES[sceneIdx];
  const imgUrl = useMemo(() => makeSceneUrl(scene.svg), [scene.svg]);

  useEffect(() => {
    if (solved) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [solved]);

  function resetPuzzle(nextSize = size, nextScene = sceneIdx) {
    setSize(nextSize);
    setSceneIdx(nextScene);
    setBoard(createSolvableBoard(nextSize));
    setSelectedIdx(null);
    setMoves(0);
    setSeconds(0);
    setSolved(false);
  }

  function checkSolved(nextBoard: number[]) {
    const isWin = nextBoard.every((val, idx) => val === idx);
    if (isWin) {
      setSolved(true);
      gameSfx.fanfare();
      triggerConfetti(["#9c1c6b", "#e5bc5b", "#ff80ab"]);
      const score = Math.max(100, 1000 - moves * 10 - seconds * 2 + (size === 4 ? 300 : 0));
      onFinish(score, { completed: true });
    }
  }

  function handleTileClick(idx: number) {
    if (solved) return;
    const total = size * size;
    const emptyVal = total - 1;

    if (mode === "slide") {
      const emptyIdx = board.indexOf(emptyVal);
      const r1 = Math.floor(idx / size);
      const c1 = idx % size;
      const r2 = Math.floor(emptyIdx / size);
      const c2 = emptyIdx % size;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
      const copy = [...board];
      [copy[emptyIdx], copy[idx]] = [copy[idx], copy[emptyIdx]];
      setBoard(copy);
      setMoves((m) => m + 1);
      gameSfx.click();
      checkSolved(copy);
    } else {
      if (selectedIdx === null) {
        setSelectedIdx(idx);
        gameSfx.click();
      } else if (selectedIdx === idx) {
        setSelectedIdx(null);
      } else {
        const copy = [...board];
        [copy[selectedIdx], copy[idx]] = [copy[idx], copy[selectedIdx]];
        setBoard(copy);
        setSelectedIdx(null);
        setMoves((m) => m + 1);
        gameSfx.pop();
        checkSolved(copy);
      }
    }
  }

  const finalScore = Math.max(100, 1000 - moves * 10 - seconds * 2 + (size === 4 ? 300 : 0));

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`${shared.tabBtn} ${i === sceneIdx ? shared.tabBtnActive : ""}`}
              onClick={() => resetPuzzle(size, i)}
            >
              {s.emoji} {s.name}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🧩 Moves: {moves}</span>
          <span className={shared.hudPill}>⏱ {seconds}s</span>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
        <div className={shared.tabRow}>
          <button
            type="button"
            className={`${shared.tabBtn} ${size === 3 ? shared.tabBtnActive : ""}`}
            onClick={() => resetPuzzle(3, sceneIdx)}
          >
            3×3 Cozy
          </button>
          <button
            type="button"
            className={`${shared.tabBtn} ${size === 4 ? shared.tabBtnActive : ""}`}
            onClick={() => resetPuzzle(4, sceneIdx)}
          >
            4×4 Classic
          </button>
          <button
            type="button"
            className={`${shared.tabBtn} ${mode === "slide" ? shared.tabBtnActive : ""}`}
            onClick={() => {
              setMode("slide");
              setSelectedIdx(null);
            }}
          >
            Slide Mode
          </button>
          <button
            type="button"
            className={`${shared.tabBtn} ${mode === "swap" ? shared.tabBtnActive : ""}`}
            onClick={() => setMode("swap")}
          >
            Swap Mode
          </button>
        </div>

        <div className={shared.hudGroup}>
          <button
            type="button"
            className={shared.secondaryBtn}
            onMouseDown={() => setPeek(true)}
            onMouseUp={() => setPeek(false)}
            onMouseLeave={() => setPeek(false)}
            onClick={() => setPeek((p) => !p)}
          >
            👁 {peek ? "Hide Preview" : "Peek Original"}
          </button>
          <button type="button" className={shared.secondaryBtn} onClick={() => resetPuzzle(size, sceneIdx)}>
            🔀 Shuffle
          </button>
        </div>
      </div>

      {solved ? (
        <div className={shared.resultCard}>
          <img
            src={imgUrl}
            alt={scene.name}
            style={{ width: 210, height: 210, borderRadius: 18, boxShadow: "0 12px 26px rgba(76,14,94,0.22)" }}
          />
          <h3 className={shared.resultTitle}>{scene.name} Complete!</h3>
          <div className={shared.resultScore}>{finalScore} pts</div>
          <p className={shared.resultSub}>
            Solved in {moves} moves and {seconds} seconds.
          </p>
          <div className={shared.resultActions}>
            <button type="button" className={shared.primaryBtn} onClick={() => resetPuzzle(size, (sceneIdx + 1) % SCENES.length)}>
              Next Scene →
            </button>
            <button type="button" className={shared.secondaryBtn} onClick={() => resetPuzzle(size, sceneIdx)}>
              Play Again
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <div
            style={{
              width: "min(380px, 100%)",
              aspectRatio: "1 / 1",
              position: "relative",
              borderRadius: 18,
              overflow: "hidden",
              border: "3px solid #9c1c6b",
              background: "#2d0a38",
              boxShadow: "0 16px 36px rgba(76,14,94,0.22)",
            }}
          >
            {peek ? (
              <img src={imgUrl} alt={scene.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${size}, 1fr)`,
                  gridTemplateRows: `repeat(${size}, 1fr)`,
                  gap: 3,
                  width: "100%",
                  height: "100%",
                  padding: 3,
                }}
              >
                {board.map((tileVal, idx) => {
                  const isEmpty = mode === "slide" && tileVal === size * size - 1;
                  const origRow = Math.floor(tileVal / size);
                  const origCol = tileVal % size;
                  const bgX = (origCol / (size - 1)) * 100;
                  const bgY = (origRow / (size - 1)) * 100;
                  const isSel = selectedIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTileClick(idx)}
                      style={{
                        border: isSel ? "3px solid #f5db8c" : "none",
                        borderRadius: 8,
                        cursor: isEmpty ? "default" : "pointer",
                        backgroundColor: isEmpty ? "rgba(255,255,255,0.08)" : undefined,
                        backgroundImage: isEmpty ? undefined : `url("${imgUrl}")`,
                        backgroundSize: `${size * 100}% ${size * 100}%`,
                        backgroundPosition: `${bgX}% ${bgY}%`,
                        transition: "transform 0.14s ease",
                        transform: isSel ? "scale(0.95)" : undefined,
                      }}
                      aria-label={`Tile ${idx + 1}`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
