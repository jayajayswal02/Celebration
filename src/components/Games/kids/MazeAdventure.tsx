"use client";

import React, { useCallback, useEffect, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface Cell {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
  visited: boolean;
}

function generateMaze(size: number): Cell[][] {
  const grid: Cell[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({
      top: true,
      right: true,
      bottom: true,
      left: true,
      visited: false,
    }))
  );

  const stack: Array<[number, number]> = [[0, 0]];
  grid[0][0].visited = true;

  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const options: Array<[number, number, keyof Cell, keyof Cell]> = [];
    if (r > 0 && !grid[r - 1][c].visited) options.push([r - 1, c, "top", "bottom"]);
    if (r < size - 1 && !grid[r + 1][c].visited) options.push([r + 1, c, "bottom", "top"]);
    if (c > 0 && !grid[r][c - 1].visited) options.push([r, c - 1, "left", "right"]);
    if (c < size - 1 && !grid[r][c + 1].visited) options.push([r, c + 1, "right", "left"]);

    if (options.length === 0) {
      stack.pop();
    } else {
      const [nr, nc, wallA, wallB] = options[Math.floor(Math.random() * options.length)];
      (grid[r][c][wallA] as boolean) = false;
      (grid[nr][nc][wallB] as boolean) = false;
      grid[nr][nc].visited = true;
      stack.push([nr, nc]);
    }
  }
  return grid;
}

function makeStars(size: number): string[] {
  const picks = new Set<string>();
  while (picks.size < Math.min(5, size)) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if ((r === 0 && c === 0) || (r === size - 1 && c === size - 1)) continue;
    picks.add(`${r},${c}`);
  }
  return Array.from(picks);
}

export default function MazeAdventure({ onFinish }: GameProps) {
  const [size, setSize] = useState(7);
  const [grid, setGrid] = useState<Cell[][]>(() => generateMaze(7));
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [stars, setStars] = useState<string[]>(() => makeStars(7));
  const [collected, setCollected] = useState(0);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);

  const reset = useCallback((nextSize: number) => {
    setSize(nextSize);
    setGrid(generateMaze(nextSize));
    setPos([0, 0]);
    setStars(makeStars(nextSize));
    setCollected(0);
    setMoves(0);
    setSeconds(0);
    setWon(false);
  }, []);

  useEffect(() => {
    if (won) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [won]);

  const move = useCallback(
    (dir: "up" | "down" | "left" | "right") => {
      if (won) return;
      const [r, c] = pos;
      const cell = grid[r][c];
      let nr = r;
      let nc = c;
      if (dir === "up" && !cell.top) nr--;
      else if (dir === "down" && !cell.bottom) nr++;
      else if (dir === "left" && !cell.left) nc--;
      else if (dir === "right" && !cell.right) nc++;
      else return;

      setPos([nr, nc]);
      setMoves((m) => m + 1);
      gameSfx.tick();

      const key = `${nr},${nc}`;
      if (stars.includes(key)) {
        setStars((s) => s.filter((k) => k !== key));
        setCollected((x) => x + 1);
        gameSfx.coin();
      }

      if (nr === size - 1 && nc === size - 1) {
        setWon(true);
        gameSfx.fanfare();
        triggerConfetti(["#0277bd", "#ffca28", "#43a047"]);
        const score = Math.max(150, 600 + (collected + (stars.includes(key) ? 1 : 0)) * 100 - moves * 4 - seconds * 2);
        onFinish(score, { completed: true });
      }
    },
    [collected, grid, moves, onFinish, pos, seconds, size, stars, won]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") move("up");
      else if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") move("down");
      else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") move("left");
      else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") move("right");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  const finalScore = Math.max(150, 600 + collected * 100 - moves * 4 - seconds * 2);

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {[
            { label: "Easy (7×7)", s: 7 },
            { label: "Medium (9×9)", s: 9 },
            { label: "Hard (11×11)", s: 11 },
          ].map((opt) => (
            <button
              key={opt.s}
              type="button"
              className={`${shared.tabBtn} ${size === opt.s ? shared.tabBtnActive : ""}`}
              onClick={() => reset(opt.s)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>⭐ {collected}</span>
          <span className={shared.hudPill}>👣 {moves}</span>
          <span className={shared.hudPill}>⏱ {seconds}s</span>
        </div>
      </div>

      {won ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>👑🧰</div>
          <h3 className={shared.resultTitle}>Treasure Chest Found!</h3>
          <div className={shared.resultScore}>{finalScore} pts</div>
          <p className={shared.resultSub}>
            Escaped the maze in {moves} steps ({seconds}s) with {collected} bonus stars!
          </p>
          <button type="button" className={shared.primaryBtn} onClick={() => reset(size)}>
            🧭 New Random Maze
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: "min(440px, 100%)",
              aspectRatio: "1 / 1",
              display: "grid",
              gridTemplateColumns: `repeat(${size}, 1fr)`,
              gridTemplateRows: `repeat(${size}, 1fr)`,
              background: "#e0f2fe",
              border: "4px solid #0277bd",
              borderRadius: 16,
              overflow: "hidden",
              boxShadow: "0 14px 32px rgba(2,119,189,0.18)",
            }}
          >
            {grid.flatMap((row, r) =>
              row.map((cell, c) => {
                const isPlayer = pos[0] === r && pos[1] === c;
                const isExit = r === size - 1 && c === size - 1;
                const hasStar = stars.includes(`${r},${c}`);
                return (
                  <div
                    key={`${r}-${c}`}
                    style={{
                      borderTop: cell.top ? "2.5px solid #01579b" : "1px solid transparent",
                      borderRight: cell.right ? "2.5px solid #01579b" : "1px solid transparent",
                      borderBottom: cell.bottom ? "2.5px solid #01579b" : "1px solid transparent",
                      borderLeft: cell.left ? "2.5px solid #01579b" : "1px solid transparent",
                      background: isPlayer ? "#bae6fd" : isExit ? "#fef3c7" : "#f8fafc",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: size >= 11 ? "0.95rem" : "1.25rem",
                    }}
                  >
                    {isPlayer ? "🧒" : isExit ? "🧰" : hasStar ? "⭐" : ""}
                  </div>
                );
              })
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 56px)", gap: 6 }}>
            <div />
            <button type="button" className={shared.secondaryBtn} onClick={() => move("up")} style={{ padding: 12 }}>⬆️</button>
            <div />
            <button type="button" className={shared.secondaryBtn} onClick={() => move("left")} style={{ padding: 12 }}>⬅️</button>
            <button type="button" className={shared.secondaryBtn} onClick={() => move("down")} style={{ padding: 12 }}>⬇️</button>
            <button type="button" className={shared.secondaryBtn} onClick={() => move("right")} style={{ padding: 12 }}>➡️</button>
          </div>
        </div>
      )}
    </div>
  );
}
