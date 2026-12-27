"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const ELEMENTS = [
  { id: "fire", label: "Fire 🔥", vibe: "Passionate & bold" },
  { id: "water", label: "Water 🌊", vibe: "Deep & dreamy" },
  { id: "earth", label: "Earth 🌿", vibe: "Warm & grounded" },
  { id: "air", label: "Air ☁️", vibe: "Playful & curious" },
];

const LANGUAGES = [
  "Words of Affirmation",
  "Quality Time",
  "Thoughtful Gifts",
  "Acts of Service",
  "Warm Hugs",
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export default function LoveCompatibilityTest({ onFinish }: GameProps) {
  const [nameA, setNameA] = useState("");
  const [nameB, setNameB] = useState("");
  const [elemA, setElemA] = useState("fire");
  const [elemB, setElemB] = useState("air");
  const [langA, setLangA] = useState(LANGUAGES[1]);
  const [langB, setLangB] = useState(LANGUAGES[0]);
  const [sliders, setSliders] = useState({
    adventure: 75,
    cozy: 60,
    music: 80,
    spontaneity: 65,
  });
  const [stage, setStage] = useState<"form" | "analyzing" | "report">("form");
  const [progressPct, setProgressPct] = useState(0);

  const report = useMemo(() => {
    const cleanA = (nameA.trim() || "Romeo").toLowerCase();
    const cleanB = (nameB.trim() || "Juliet").toLowerCase();
    const pairKey = [cleanA, cleanB].sort().join("::");
    const seed = hashString(pairKey + elemA + elemB);
    const sameLang = langA === langB ? 10 : 4;
    const elemSynergy =
      elemA === elemB
        ? 9
        : (elemA === "fire" && elemB === "air") ||
          (elemA === "air" && elemB === "fire") ||
          (elemA === "water" && elemB === "earth") ||
          (elemA === "earth" && elemB === "water")
        ? 12
        : 6;

    const chemistry = Math.min(99, 68 + (seed % 22) + elemSynergy - 3);
    const trust = Math.min(99, 72 + ((seed >> 3) % 18) + sameLang - 2);
    const adventure = Math.min(99, 55 + Math.round(sliders.adventure * 0.42));
    const cozy = Math.min(99, 58 + Math.round(sliders.cozy * 0.39));
    const humor = Math.min(99, 65 + Math.round((sliders.music + sliders.spontaneity) * 0.16));
    const overall = Math.round((chemistry + trust + adventure + cozy + humor) / 5);

    let title = "Golden Hour Soulmates";
    let message = "You balance playful sparks with unmistakable calm. Keep writing spontaneous chapters together!";
    if (overall >= 92) {
      title = "Cosmic Twin Flames";
      message = "Rare harmony! Your energies amplify each other like fireworks under a velvet night sky.";
    } else if (overall >= 85) {
      title = "Timeless Heart Match";
      message = "Deep comfort meets magnetic curiosity — coffee runs and grand trips both feel magical with you two.";
    } else if (overall >= 76) {
      title = "Playful Spark Duo";
      message = "Opposites attract in the sweetest ways! Your differences keep every date night surprising and fresh.";
    }

    return {
      overall,
      title,
      message,
      axes: [
        { label: "Chemistry", value: chemistry, color: "#d81b60" },
        { label: "Trust", value: trust, color: "#8e24aa" },
        { label: "Adventure", value: adventure, color: "#f59e0b" },
        { label: "Cozy Factor", value: cozy, color: "#ec4899" },
        { label: "Humor & Vibe", value: humor, color: "#6366f1" },
      ],
    };
  }, [nameA, nameB, elemA, elemB, langA, langB, sliders]);

  function runTest() {
    gameSfx.click();
    setStage("analyzing");
    setProgressPct(10);
    const interval = setInterval(() => {
      setProgressPct((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setStage("report");
          gameSfx.fanfare();
          triggerConfetti(["#d81b60", "#ff80ab", "#e5bc5b", "#8e24aa"]);
          onFinish(report.overall, { completed: true });
          return 100;
        }
        return prev + 18;
      });
    }, 150);
  }

  // Build SVG radar polygon
  const cx = 130;
  const cy = 125;
  const radius = 84;
  const axes = report.axes;
  const points = axes
    .map((axis, i) => {
      const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
      const r = (axis.value / 100) * radius;
      return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
    })
    .join(" ");

  if (stage === "analyzing") {
    return (
      <div className={shared.resultCard}>
        <motion.div
          animate={{ scale: [1, 1.25, 1] }}
          transition={{ duration: 0.7, repeat: Infinity }}
          style={{ fontSize: "4rem" }}
        >
          💞
        </motion.div>
        <h3 className={shared.resultTitle}>Reading Your Heart Frequencies...</h3>
        <div
          style={{
            width: "min(360px, 100%)",
            height: 14,
            borderRadius: 999,
            background: "#f3e3f0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: "100%",
              background: "linear-gradient(90deg, #d81b60, #8e24aa)",
              transition: "width 0.14s ease",
            }}
          />
        </div>
        <p className={shared.resultSub}>Blending names, elemental moods & love languages...</p>
      </div>
    );
  }

  if (stage === "report") {
    return (
      <div className={shared.gameWrap}>
        <div
          style={{
            background: "linear-gradient(145deg, #fff1f7 0%, #f7eefc 100%)",
            border: "2px solid rgba(216,27,96,0.22)",
            borderRadius: 24,
            padding: 24,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 24,
            alignItems: "center",
          }}
        >
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 10 }}>
            <span style={{ fontWeight: 800, color: "#ad1457", fontSize: "0.86rem" }}>
              {(nameA.trim() || "Partner A")} + {(nameB.trim() || "Partner B")}
            </span>
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{
                width: 150,
                height: 150,
                margin: "0 auto",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #d81b60, #8e24aa)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                boxShadow: "0 16px 36px rgba(216,27,96,0.3)",
              }}
            >
              <span style={{ fontSize: "2.7rem", fontWeight: 800, lineHeight: 1 }}>
                {report.overall}%
              </span>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, opacity: 0.9 }}>SYNC</span>
            </motion.div>
            <h3 style={{ fontSize: "1.5rem", color: "#4c0e5e" }}>{report.title}</h3>
            <p style={{ fontSize: "0.92rem", color: "#5e446b" }}>{report.message}</p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <svg viewBox="0 0 260 250" width="260" height="250" aria-label="Compatibility Radar">
              {[0.33, 0.66, 1].map((scale) => {
                const ring = axes
                  .map((_, i) => {
                    const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                    return `${cx + Math.cos(angle) * radius * scale},${cy + Math.sin(angle) * radius * scale}`;
                  })
                  .join(" ");
                return (
                  <polygon
                    key={scale}
                    points={ring}
                    fill="none"
                    stroke="rgba(142,36,170,0.18)"
                    strokeWidth="1.5"
                  />
                );
              })}
              {axes.map((axis, i) => {
                const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                const lx = cx + Math.cos(angle) * (radius + 26);
                const ly = cy + Math.sin(angle) * (radius + 20);
                return (
                  <g key={axis.label}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={cx + Math.cos(angle) * radius}
                      y2={cy + Math.sin(angle) * radius}
                      stroke="rgba(142,36,170,0.16)"
                    />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#4c0e5e"
                    >
                      {axis.label}
                    </text>
                  </g>
                );
              })}
              <polygon
                points={points}
                fill="rgba(216,27,96,0.28)"
                stroke="#d81b60"
                strokeWidth="2.5"
              />
            </svg>

            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
              {axes.map((a) => (
                <div key={a.label} style={{ fontSize: "0.82rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                    <span>{a.label}</span>
                    <span style={{ color: a.color }}>{a.value}%</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: "#efe2f1", overflow: "hidden" }}>
                    <div style={{ width: `${a.value}%`, height: "100%", background: a.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={shared.resultActions}>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => setStage("form")}
          >
            🔄 Test Another Match
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={shared.gameWrap}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        <div
          style={{
            background: "#fff5f9",
            border: "1.5px solid rgba(216,27,96,0.2)",
            borderRadius: 18,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h3 style={{ color: "#c2185b" }}>💗 Person One</h3>
          <input
            className={shared.inputField}
            placeholder="First name (e.g. Ananya)"
            value={nameA}
            onChange={(e) => setNameA(e.target.value)}
            maxLength={24}
          />
          <select
            className={shared.selectField}
            value={elemA}
            onChange={(e) => setElemA(e.target.value)}
          >
            {ELEMENTS.map((el) => (
              <option key={el.id} value={el.id}>
                {el.label} — {el.vibe}
              </option>
            ))}
          </select>
          <select
            className={shared.selectField}
            value={langA}
            onChange={(e) => setLangA(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>

        <div
          style={{
            background: "#f8f0fc",
            border: "1.5px solid rgba(142,36,170,0.2)",
            borderRadius: 18,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h3 style={{ color: "#8e24aa" }}>💜 Person Two</h3>
          <input
            className={shared.inputField}
            placeholder="First name (e.g. Aarav)"
            value={nameB}
            onChange={(e) => setNameB(e.target.value)}
            maxLength={24}
          />
          <select
            className={shared.selectField}
            value={elemB}
            onChange={(e) => setElemB(e.target.value)}
          >
            {ELEMENTS.map((el) => (
              <option key={el.id} value={el.id}>
                {el.label} — {el.vibe}
              </option>
            ))}
          </select>
          <select
            className={shared.selectField}
            value={langB}
            onChange={(e) => setLangB(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div
        style={{
          background: "#fff",
          border: "1px solid rgba(110,28,133,0.14)",
          borderRadius: 18,
          padding: 18,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        {(
          [
            ["adventure", "🌍 Weekend Adventure Energy"],
            ["cozy", "☕ Cozy Movie-Night Vibe"],
            ["music", "🎵 Shared Music Rhythm"],
            ["spontaneity", "⚡ Spontaneous Road Trips"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} style={{ display: "flex", flexDirection: "column", gap: 6, fontWeight: 700, fontSize: "0.86rem" }}>
            <span style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{label}</span>
              <span style={{ color: "#c2185b" }}>{sliders[key]}%</span>
            </span>
            <input
              type="range"
              min={10}
              max={100}
              value={sliders[key]}
              onChange={(e) => setSliders((s) => ({ ...s, [key]: Number(e.target.value) }))}
              style={{ accentColor: "#d81b60" }}
            />
          </label>
        ))}
      </div>

      <div style={{ textAlign: "center" }}>
        <button type="button" className={shared.primaryBtn} onClick={runTest}>
          💞 Analyze Our Love Compatibility
        </button>
      </div>
    </div>
  );
}
