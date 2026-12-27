"use client";

import React, { useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface PlacedItem {
  id: number;
  emoji: string;
  label: string;
  x: number;
  y: number;
  scale: number;
}

const FURNITURE = [
  { emoji: "🛏️", label: "Bed" },
  { emoji: "🛋️", label: "Sofa" },
  { emoji: "🪴", label: "Plant" },
  { emoji: "📚", label: "Books" },
  { emoji: "💡", label: "Lamp" },
  { emoji: "🖼️", label: "Art" },
  { emoji: "🪑", label: "Chair" },
  { emoji: "🐈", label: "Kitty" },
  { emoji: "🎸", label: "Guitar" },
  { emoji: "🧸", label: "Plush" },
  { emoji: "✨", label: "Lights" },
  { emoji: "☕", label: "Table" },
];

const WALL_PALETTES = [
  { label: "Blush", wall: "#fce7f3", floor: "#e7c9a9" },
  { label: "Sage", wall: "#dcfce7", floor: "#d6b892" },
  { label: "Sky", wall: "#e0f2fe", floor: "#cbd5e1" },
  { label: "Sunset", wall: "#ffedd5", floor: "#b08968" },
  { label: "Midnight", wall: "#312e81", floor: "#475569" },
];

export default function DesignYourDreamRoom({ onFinish }: GameProps) {
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [items, setItems] = useState<PlacedItem[]>([
    { id: 1, emoji: "🛋️", label: "Sofa", x: 45, y: 66, scale: 1.4 },
    { id: 2, emoji: "🪴", label: "Plant", x: 16, y: 66, scale: 1.2 },
    { id: 3, emoji: "✨", label: "Lights", x: 50, y: 20, scale: 1.2 },
  ]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const draggingId = useRef<number | null>(null);

  const pal = WALL_PALETTES[paletteIdx];

  function addItem(emoji: string, label: string) {
    const next: PlacedItem = {
      id: Date.now(),
      emoji,
      label,
      x: 35 + Math.random() * 30,
      y: 45 + Math.random() * 26,
      scale: 1.2,
    };
    setItems((prev) => [...prev, next]);
    setSelectedId(next.id);
    gameSfx.pop();
  }

  function handleMove(clientX: number, clientY: number) {
    if (!draggingId.current || !roomRef.current) return;
    const rect = roomRef.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(90, ((clientY - rect.top) / rect.height) * 100));
    setItems((prev) => prev.map((it) => (it.id === draggingId.current ? { ...it, x, y } : it)));
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {WALL_PALETTES.map((p, i) => (
            <button
              key={p.label}
              type="button"
              className={`${shared.tabBtn} ${paletteIdx === i ? shared.tabBtnActive : ""}`}
              onClick={() => setPaletteIdx(i)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>Items: {items.length}</span>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              gameSfx.fanfare();
              triggerConfetti(["#c2571a", "#facc15", "#ec4899"]);
              onFinish(items.length * 40, { completed: true });
            }}
          >
            ✨ Save Dream Room
          </button>
        </div>
      </div>

      <div
        ref={roomRef}
        onPointerMove={(e) => handleMove(e.clientX, e.clientY)}
        onPointerUp={() => {
          draggingId.current = null;
        }}
        onPointerLeave={() => {
          draggingId.current = null;
        }}
        style={{
          position: "relative",
          width: "100%",
          height: 360,
          borderRadius: 24,
          overflow: "hidden",
          border: "3px solid rgba(110,28,133,0.18)",
          background: `linear-gradient(180deg, ${pal.wall} 0%, ${pal.wall} 64%, ${pal.floor} 64%, ${pal.floor} 100%)`,
          touchAction: "none",
          boxShadow: "inset 0 -8px 20px rgba(0,0,0,0.08)",
        }}
      >
        {/* Cozy Window */}
        <div
          style={{
            position: "absolute",
            top: 38,
            left: "50%",
            transform: "translateX(-50%)",
            width: 120,
            height: 92,
            borderRadius: 12,
            border: "6px solid #fff",
            background: paletteIdx === 4 ? "linear-gradient(180deg, #0f172a, #4c1d95)" : "linear-gradient(180deg, #bae6fd, #fef3c7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "2rem",
          }}
        >
          {paletteIdx === 4 ? "🌙" : "☀️"}
        </div>

        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              setSelectedId(it.id);
              draggingId.current = it.id;
            }}
            style={{
              position: "absolute",
              left: `${it.x}%`,
              top: `${it.y}%`,
              transform: `translate(-50%, -50%) scale(${it.scale})`,
              border: selectedId === it.id ? "2px dashed #4c0e5e" : "none",
              background: "transparent",
              fontSize: "2.4rem",
              cursor: "grab",
              padding: 4,
              borderRadius: 12,
            }}
          >
            {it.emoji}
          </button>
        ))}
      </div>

      {selectedId && (
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => setItems((arr) => arr.map((x) => (x.id === selectedId ? { ...x, scale: Math.min(2.2, x.scale + 0.2) } : x)))}
          >
            🔍 Bigger
          </button>
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => setItems((arr) => arr.map((x) => (x.id === selectedId ? { ...x, scale: Math.max(0.7, x.scale - 0.2) } : x)))}
          >
            Smaller
          </button>
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => {
              setItems((arr) => arr.filter((x) => x.id !== selectedId));
              setSelectedId(null);
            }}
          >
            🗑 Remove Item
          </button>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {FURNITURE.map((f) => (
          <button
            key={f.label}
            type="button"
            className={shared.secondaryBtn}
            onClick={() => addItem(f.emoji, f.label)}
          >
            {f.emoji} {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
