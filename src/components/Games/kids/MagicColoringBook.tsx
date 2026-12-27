"use client";

import React, { useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const CRAYONS = [
  "#ff4d6d", "#ff9e00", "#ffd60a", "#38b000", "#00b4d8",
  "#7209b7", "#ff8fab", "#8d5524", "#ffffff", "#3a86ff",
];

interface Region {
  id: string;
  label: string;
  d: string;
}

const PAGES: Array<{ id: string; name: string; emoji: string; regions: Region[] }> = [
  {
    id: "rocket",
    name: "Space Rocket",
    emoji: "🚀",
    regions: [
      { id: "bg", label: "Sky", d: "M0,0 H400 V300 H0 Z" },
      { id: "planet", label: "Planet", d: "M75,75 m-36,0 a36,36 0 1,0 72,0 a36,36 0 1,0 -72,0" },
      { id: "ring", label: "Ring", d: "M28,78 Q75,102 122,74 Q75,88 28,78 Z" },
      { id: "star1", label: "Star 1", d: "M310,48 l8,18 20,2 -15,13 5,20 -18,-10 -18,10 5,-20 -15,-13 20,-2 Z" },
      { id: "body", label: "Body", d: "M165,105 Q200,45 235,105 L235,210 H165 Z" },
      { id: "nose", label: "Nose", d: "M176,84 Q200,45 224,84 Z" },
      { id: "window", label: "Window", d: "M200,136 m-20,0 a20,20 0 1,0 40,0 a20,20 0 1,0 -40,0" },
      { id: "finL", label: "Left Fin", d: "M165,172 L130,224 L165,212 Z" },
      { id: "finR", label: "Right Fin", d: "M235,172 L270,224 L235,212 Z" },
      { id: "flame", label: "Flame", d: "M175,212 L200,278 L225,212 Z" },
    ],
  },
  {
    id: "castle",
    name: "Happy Castle",
    emoji: "🏰",
    regions: [
      { id: "sky", label: "Sky", d: "M0,0 H400 V300 H0 Z" },
      { id: "hill", label: "Meadow", d: "M0,225 Q200,185 400,225 V300 H0 Z" },
      { id: "wall", label: "Keep", d: "M115,140 H285 V255 H115 Z" },
      { id: "towerL", label: "Tower L", d: "M82,108 H126 V255 H82 Z" },
      { id: "towerR", label: "Tower R", d: "M274,108 H318 V255 H274 Z" },
      { id: "roofL", label: "Roof L", d: "M74,108 L104,48 L134,108 Z" },
      { id: "roofR", label: "Roof R", d: "M266,108 L296,48 L326,108 Z" },
      { id: "roofM", label: "Center Roof", d: "M165,140 L200,72 L235,140 Z" },
      { id: "door", label: "Gate", d: "M172,255 V208 A28,28 0 0,1 228,208 V255 Z" },
      { id: "flag", label: "Flag", d: "M200,48 H238 L228,60 L238,72 H200 Z" },
    ],
  },
  {
    id: "turtle",
    name: "Ocean Turtle",
    emoji: "🐢",
    regions: [
      { id: "sea", label: "Ocean", d: "M0,0 H400 V300 H0 Z" },
      { id: "shell", label: "Shell", d: "M115,165 A85,68 0 0,1 285,165 Z" },
      { id: "patch1", label: "Hex 1", d: "M170,122 L200,104 L230,122 L230,148 L200,162 L170,148 Z" },
      { id: "patch2", label: "Hex 2", d: "M128,158 L156,134 L170,148 L158,165 Z" },
      { id: "patch3", label: "Hex 3", d: "M230,148 L244,134 L272,158 L242,165 Z" },
      { id: "head", label: "Head", d: "M284,154 A28,22 0 1,1 340,154 A28,22 0 1,1 284,154 Z" },
      { id: "finF", label: "Front Flipper", d: "M240,165 L278,228 L230,206 Z" },
      { id: "finB", label: "Back Flipper", d: "M138,165 L96,216 L154,195 Z" },
      { id: "bubble1", label: "Bubble 1", d: "M342,92 m-14,0 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0" },
      { id: "bubble2", label: "Bubble 2", d: "M318,52 m-9,0 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0" },
    ],
  },
];

export default function MagicColoringBook({ onFinish }: GameProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [color, setColor] = useState(CRAYONS[0]);
  const [rainbow, setRainbow] = useState(false);
  const [fills, setFills] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<Array<Record<string, string>>>([]);
  const [savedBanner, setSavedBanner] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const page = PAGES[pageIdx];
  const coloredCount = page.regions.filter((r) => Boolean(fills[`${page.id}:${r.id}`])).length;

  function fillRegion(regionId: string) {
    const key = `${page.id}:${regionId}`;
    const chosen = rainbow
      ? CRAYONS[Math.floor(Math.random() * (CRAYONS.length - 1))]
      : color;
    setHistory((h) => [...h.slice(-15), fills]);
    const next = { ...fills, [key]: chosen };
    setFills(next);
    gameSfx.pop();

    const nextCount = page.regions.filter((r) => Boolean(next[`${page.id}:${r.id}`])).length;
    if (nextCount === page.regions.length) {
      gameSfx.fanfare();
      triggerConfetti(["#ff4d6d", "#ffd60a", "#00b4d8", "#7209b7"]);
      onFinish(nextCount * 50, { completed: true });
    }
  }

  function downloadPng() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 600;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 800, 600);
        ctx.drawImage(img, 0, 0, 800, 600);
        const link = document.createElement("a");
        link.download = `${page.id}-magic-art.png`;
        link.href = c.toDataURL("image/png");
        link.click();
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 1800);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {PAGES.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`${shared.tabBtn} ${i === pageIdx ? shared.tabBtnActive : ""}`}
              onClick={() => setPageIdx(i)}
            >
              {p.emoji} {p.name}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>
            🎨 Painted: {coloredCount} / {page.regions.length}
          </span>
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => {
              const last = history[history.length - 1];
              if (last) {
                setFills(last);
                setHistory((h) => h.slice(0, -1));
              }
            }}
          >
            ↩ Undo
          </button>
          <button type="button" className={shared.primaryBtn} onClick={downloadPng}>
            {savedBanner ? "Saved! ✓" : "⬇ Save PNG"}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
        {CRAYONS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setRainbow(false);
              setColor(c);
              gameSfx.click();
            }}
            aria-label={`Color ${c}`}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              background: c,
              border: !rainbow && color === c ? "3.5px solid #4c0e5e" : "2px solid rgba(0,0,0,0.18)",
              transform: !rainbow && color === c ? "scale(1.14)" : undefined,
              cursor: "pointer",
            }}
          />
        ))}
        <button
          type="button"
          onClick={() => {
            setRainbow((r) => !r);
            gameSfx.coin();
          }}
          style={{
            borderRadius: 999,
            padding: "6px 14px",
            border: rainbow ? "3px solid #4c0e5e" : "2px solid transparent",
            background: "linear-gradient(90deg, #ff4d6d, #ffd60a, #00b4d8, #7209b7)",
            color: "#fff",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          🌈 Magic Rainbow
        </button>
      </div>

      <div
        style={{
          maxWidth: 620,
          margin: "0 auto",
          width: "100%",
          borderRadius: 22,
          border: "3px solid rgba(0,131,143,0.28)",
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 14px 32px rgba(0,131,143,0.12)",
        }}
      >
        <svg ref={svgRef} viewBox="0 0 400 300" style={{ width: "100%", display: "block" }}>
          {page.regions.map((r) => (
            <path
              key={r.id}
              d={r.d}
              fill={fills[`${page.id}:${r.id}`] || "#fdfdff"}
              stroke="#2d0a38"
              strokeWidth="2.8"
              strokeLinejoin="round"
              onClick={() => fillRegion(r.id)}
              style={{ cursor: "pointer", transition: "fill 0.16s ease" }}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
