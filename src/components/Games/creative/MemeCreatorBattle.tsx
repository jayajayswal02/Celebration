"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const TEMPLATES = [
  { id: "celebrate", name: "Party Mood", emoji: "🥳", bg: "linear-gradient(135deg, #ec4899, #8b5cf6)" },
  { id: "coffee", name: "Monday Fuel", emoji: "☕", bg: "linear-gradient(135deg, #78350f, #d97706)" },
  { id: "cat", name: "Suspicious Cat", emoji: "😼", bg: "linear-gradient(135deg, #0f172a, #4c1d95)" },
  { id: "rocket", name: "To The Moon", emoji: "🚀", bg: "linear-gradient(135deg, #0369a1, #1d4ed8)" },
  { id: "cake", name: "Diet Starts Tomorrow", emoji: "🎂", bg: "linear-gradient(135deg, #be123c, #f43f5e)" },
  { id: "crown", name: "Main Character", emoji: "👑", bg: "linear-gradient(135deg, #b45309, #eab308)" },
];

interface MemeEntry {
  id: string;
  templateId: string;
  topText: string;
  bottomText: string;
  sticker: string;
  votes: number;
  author: string;
  customImg?: string;
}

const INITIAL_MEMES: MemeEntry[] = [
  { id: "m1", templateId: "coffee", topText: "ME BEFORE CHAI", bottomText: "NO THOUGHTS ONLY VIBES", sticker: "😴", votes: 3, author: "Bot Max" },
  { id: "m2", templateId: "cake", topText: "JUST ONE SMALL SLICE", bottomText: "*TAKES HALF THE CAKE*", sticker: "🤣", votes: 5, author: "Bot Aria" },
];

export default function MemeCreatorBattle({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("meme-creator-battle");
  const [mode, setMode] = useState<"studio" | "arena">("studio");
  const [tplIdx, setTplIdx] = useState(0);
  const [topText, setTopText] = useState("WHEN THE PARTY STARTS");
  const [bottomText, setBottomText] = useState("AND FREE CAKE ARRIVES");
  const [sticker, setSticker] = useState("🔥");
  const [fontSize, setFontSize] = useState(24);
  const [customImg, setCustomImg] = useState<string | null>(null);
  const [memes, setMemes] = useState<MemeEntry[]>(INITIAL_MEMES);

  const tpl = TEMPLATES[tplIdx];

  function submitMeme() {
    const entry: MemeEntry = {
      id: `user-${Date.now()}`,
      templateId: tpl.id,
      topText: topText.trim().toUpperCase() || "CAPTION",
      bottomText: bottomText.trim().toUpperCase(),
      sticker,
      votes: 1,
      author: mp.currentPlayer?.name || "You",
      customImg: customImg || undefined,
    };
    setMemes((prev) => [entry, ...prev]);
    setMode("arena");
    gameSfx.fanfare();
    triggerConfetti(["#d97706", "#ec4899", "#8b5cf6"]);
    onFinish(200, { completed: true });
    if (mp.room) {
      void mp.sendEvent("meme_submitted", entry);
      void mp.updateScore(50);
    }
  }

  function voteMeme(id: string) {
    gameSfx.coin();
    setMemes((prev) => prev.map((m) => (m.id === id ? { ...m, votes: m.votes + 1 } : m)));
  }

  const sorted = [...memes].sort((a, b) => b.votes - a.votes);

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="meme-creator-battle" gameTitle="Meme Creator Battle" mp={mp} />

      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          <button type="button" className={`${shared.tabBtn} ${mode === "studio" ? shared.tabBtnActive : ""}`} onClick={() => setMode("studio")}>
            🎨 Meme Studio
          </button>
          <button type="button" className={`${shared.tabBtn} ${mode === "arena" ? shared.tabBtnActive : ""}`} onClick={() => setMode("arena")}>
            🗳️ Voting Arena ({memes.length})
          </button>
        </div>
      </div>

      {mode === "studio" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20, alignItems: "start" }}>
          <div
            style={{
              aspectRatio: "4 / 3",
              borderRadius: 20,
              background: customImg ? "#111" : tpl.bg,
              position: "relative",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              alignItems: "center",
              padding: 18,
              textAlign: "center",
              boxShadow: "0 16px 34px rgba(0,0,0,0.18)",
            }}
          >
            {customImg && (
              <img src={customImg} alt="Custom meme" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.9 }} />
            )}
            <div style={{ position: "relative", zIndex: 2, fontWeight: 900, fontSize, color: "#fff", textShadow: "0 2px 6px rgba(0,0,0,0.85)", textTransform: "uppercase", lineHeight: 1.15 }}>
              {topText}
            </div>
            {!customImg && <div style={{ fontSize: "4.6rem", position: "relative", zIndex: 2 }}>{tpl.emoji}</div>}
            <div style={{ position: "relative", zIndex: 2, fontWeight: 900, fontSize, color: "#fde68a", textShadow: "0 2px 6px rgba(0,0,0,0.85)", textTransform: "uppercase", lineHeight: 1.15 }}>
              {bottomText}
            </div>
            {sticker && (
              <span style={{ position: "absolute", right: 16, bottom: 52, fontSize: "2.3rem", zIndex: 3, transform: "rotate(12deg)" }}>
                {sticker}
              </span>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {TEMPLATES.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className={`${shared.tabBtn} ${!customImg && tplIdx === i ? shared.tabBtnActive : ""}`}
                  onClick={() => {
                    setCustomImg(null);
                    setTplIdx(i);
                  }}
                >
                  {t.emoji} {t.name}
                </button>
              ))}
            </div>
            <input className={shared.inputField} value={topText} onChange={(e) => setTopText(e.target.value)} placeholder="Top caption..." maxLength={42} />
            <input className={shared.inputField} value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder="Bottom caption..." maxLength={42} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>Sticker:</span>
              {["🔥", "😂", "💀", "👑", "❤️", "😭", ""].map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSticker(s)}
                  className={`${shared.tabBtn} ${sticker === s ? shared.tabBtnActive : ""}`}
                >
                  {s || "None"}
                </button>
              ))}
            </div>
            <label style={{ fontSize: "0.82rem", fontWeight: 700 }}>
              Font Size: {fontSize}px
              <input type="range" min={16} max={34} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} style={{ width: "100%" }} />
            </label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <label className={shared.secondaryBtn} style={{ cursor: "pointer" }}>
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => typeof r.result === "string" && setCustomImg(r.result);
                    r.readAsDataURL(f);
                  }}
                />
              </label>
              <button type="button" className={shared.primaryBtn} onClick={submitMeme}>
                🚀 Submit to Battle Arena
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          {sorted.map((m, rank) => {
            const t = TEMPLATES.find((x) => x.id === m.templateId) ?? TEMPLATES[0];
            return (
              <div key={m.id} style={{ background: "#fff", border: "1.5px solid rgba(217,119,6,0.22)", borderRadius: 18, overflow: "hidden" }}>
                <div style={{ aspectRatio: "4 / 3", background: m.customImg ? "#111" : t.bg, position: "relative", padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center", textAlign: "center" }}>
                  {m.customImg && <img src={m.customImg} alt={m.topText} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
                  <strong style={{ position: "relative", color: "#fff", textShadow: "0 2px 5px #000", fontSize: "0.95rem" }}>{m.topText}</strong>
                  {!m.customImg && <span style={{ fontSize: "3rem", position: "relative" }}>{t.emoji}</span>}
                  <strong style={{ position: "relative", color: "#fde68a", textShadow: "0 2px 5px #000", fontSize: "0.95rem" }}>{m.bottomText}</strong>
                </div>
                <div style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ fontSize: "0.84rem", color: "#4c0e5e" }}>#{rank + 1} {m.author}</strong>
                    <div style={{ fontSize: "0.75rem", color: "#7c6788" }}>{m.votes} votes</div>
                  </div>
                  <button type="button" className={shared.primaryBtn} style={{ padding: "6px 14px", fontSize: "0.8rem" }} onClick={() => voteMeme(m.id)}>
                    👍 Vote
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
