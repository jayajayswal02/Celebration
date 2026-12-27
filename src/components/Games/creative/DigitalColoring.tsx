"use client";

import React, { useMemo, useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const PALETTES = {
  "Royal Purple": ["#4c0e5e", "#7e22ce", "#c2185b", "#e5bc5b", "#f9a8d4", "#f3e8ff"],
  "Sunset Gold": ["#9a3412", "#ea580c", "#f59e0b", "#facc15", "#fda4af", "#fff7ed"],
  "Ocean Glass": ["#0c4a6e", "#0284c7", "#06b6d4", "#2dd4bf", "#a5f3fc", "#f0f9ff"],
};

export default function DigitalColoring({ onFinish }: GameProps) {
  const [palName, setPalName] = useState<keyof typeof PALETTES>("Royal Purple");
  const [color, setColor] = useState(PALETTES["Royal Purple"][0]);
  const [fills, setFills] = useState<Record<string, string>>({});
  const svgRef = useRef<SVGSVGElement | null>(null);

  const petals = useMemo(() => {
    const out: Array<{ id: string; transform: string; d: string; ring: number }> = [];
    for (let i = 0; i < 12; i++) {
      out.push({ id: `outer-${i}`, ring: 1, transform: `rotate(${i * 30} 150 150)`, d: "M150,150 Q126,65 150,24 Q174,65 150,150 Z" });
      out.push({ id: `mid-${i}`, ring: 2, transform: `rotate(${i * 30 + 15} 150 150)`, d: "M150,150 Q130,96 150,58 Q170,96 150,150 Z" });
      out.push({ id: `inner-${i}`, ring: 3, transform: `rotate(${i * 30} 150 150)`, d: "M150,150 Q138,118 150,94 Q162,118 150,150 Z" });
    }
    return out;
  }, []);

  const filledCount = Object.keys(fills).length;
  const pct = Math.min(100, Math.round((filledCount / (petals.length + 1)) * 100));

  function paint(id: string) {
    gameSfx.click();
    const next = { ...fills, [id]: color };
    setFills(next);
    if (Object.keys(next).length === petals.length + 1) {
      gameSfx.fanfare();
      triggerConfetti(PALETTES[palName]);
      onFinish(500, { completed: true });
    }
  }

  function downloadPng() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 600;
      c.height = 600;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 600, 600);
        ctx.drawImage(img, 0, 0, 600, 600);
        const a = document.createElement("a");
        a.download = "mandala-art.png";
        a.href = c.toDataURL("image/png");
        a.click();
        onFinish(Math.max(100, pct * 5), { completed: true });
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {(Object.keys(PALETTES) as Array<keyof typeof PALETTES>).map((name) => (
            <button
              key={name}
              type="button"
              className={`${shared.tabBtn} ${palName === name ? shared.tabBtnActive : ""}`}
              onClick={() => {
                setPalName(name);
                setColor(PALETTES[name][0]);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🪷 {pct}% Filled</span>
          <button type="button" className={shared.secondaryBtn} onClick={() => setFills({})}>Clear</button>
          <button type="button" className={shared.primaryBtn} onClick={downloadPng}>⬇ Save PNG</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        {PALETTES[palName].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            style={{ width: 36, height: 36, borderRadius: "50%", background: c, border: color === c ? "3.5px solid #2d0a38" : "2px solid rgba(0,0,0,0.16)", cursor: "pointer" }}
          />
        ))}
      </div>

      <div style={{ maxWidth: 420, margin: "0 auto", width: "100%", borderRadius: 24, padding: 14, background: "#fff", border: "2px solid rgba(156,28,107,0.18)", boxShadow: "0 14px 30px rgba(76,14,94,0.1)" }}>
        <svg ref={svgRef} viewBox="0 0 300 300" style={{ width: "100%", display: "block" }}>
          <circle cx="150" cy="150" r="136" fill="#faf5fc" stroke="#d8b4fe" strokeWidth="2" />
          {petals.map((p) => (
            <path
              key={p.id}
              d={p.d}
              transform={p.transform}
              fill={fills[p.id] || "#ffffff"}
              stroke="#4c0e5e"
              strokeWidth="1.8"
              onClick={() => paint(p.id)}
              style={{ cursor: "pointer", transition: "fill 0.16s ease" }}
            />
          ))}
          <circle
            cx="150"
            cy="150"
            r="26"
            fill={fills["center"] || "#ffffff"}
            stroke="#4c0e5e"
            strokeWidth="2.2"
            onClick={() => paint("center")}
            style={{ cursor: "pointer" }}
          />
        </svg>
      </div>
    </div>
  );
}
