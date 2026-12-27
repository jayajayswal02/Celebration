"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const PROMPTS = [
  "Who said 'I love you' first?",
  "Who takes longer to get ready?",
  "Who is the better cook?",
  "Who is more likely to cry during the vows?",
  "Who steals the blanket at night?",
  "Who makes the funnier jokes?",
  "Who is always running 5 minutes late?",
  "Who plans the surprise vacations?",
];

export default function BrideVsGroom({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("bride-vs-groom");
  const [brideName, setBrideName] = useState("Bride");
  const [groomName, setGroomName] = useState("Groom");
  const [idx, setIdx] = useState(0);
  const [bridePick, setBridePick] = useState<"bride" | "groom" | null>(null);
  const [groomPick, setGroomPick] = useState<"bride" | "groom" | null>(null);
  const [history, setHistory] = useState<Array<{ q: string; b: string; g: string; match: boolean }>>([]);
  const [done, setDone] = useState(false);

  const prompt = PROMPTS[idx % PROMPTS.length];

  function lockIn() {
    if (!bridePick || !groomPick) return;
    const match = bridePick === groomPick;
    if (match) {
      gameSfx.correct();
      if (mp.room) void mp.updateScore(100);
    } else {
      gameSfx.pop();
    }
    const next = [...history, { q: prompt, b: bridePick, g: groomPick, match }];
    setHistory(next);
    setBridePick(null);
    setGroomPick(null);
    if (idx + 1 >= PROMPTS.length) {
      setDone(true);
      const agreed = next.filter((h) => h.match).length;
      gameSfx.fanfare();
      triggerConfetti(["#b8860b", "#6a1b9a", "#f5db8c", "#ff80ab"]);
      onFinish(Math.round((agreed / PROMPTS.length) * 100), { completed: true });
    } else {
      setIdx(idx + 1);
    }
  }

  const agreed = history.filter((h) => h.match).length;
  const pct = history.length ? Math.round((agreed / history.length) * 100) : 0;

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="bride-vs-groom" gameTitle="Bride vs Groom" mp={mp} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <input className={shared.inputField} value={brideName} onChange={(e) => setBrideName(e.target.value)} placeholder="Bride's Name" />
        <input className={shared.inputField} value={groomName} onChange={(e) => setGroomName(e.target.value)} placeholder="Groom's Name" />
      </div>

      {done ? (
        <div className={shared.gameWrap}>
          <div className={shared.resultCard}>
            <div className={shared.resultEmoji}>💍👠👞</div>
            <h3 className={shared.resultTitle}>
              {brideName} &amp; {groomName} Agreed on {agreed} / {PROMPTS.length}!
            </h3>
            <div className={shared.resultScore}>{pct}% Couple Sync</div>
            <button
              type="button"
              className={shared.primaryBtn}
              onClick={() => {
                setIdx(0);
                setHistory([]);
                setDone(false);
              }}
            >
              Play Again
            </button>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            {history.map((h, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", padding: "9px 14px", borderRadius: 12, background: h.match ? "#eaf8f1" : "#fef5e7", fontSize: "0.86rem" }}>
                <strong>{h.match ? "💖" : "😜"} {h.q}</strong>
                <span>{brideName}: <b>{h.b === "bride" ? brideName : groomName}</b> • {groomName}: <b>{h.g === "bride" ? brideName : groomName}</b></span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ background: "linear-gradient(135deg, #fbf5e8, #f7eefc)", borderRadius: 22, padding: 24, border: "2px solid rgba(158,107,39,0.28)", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ textAlign: "center" }}>
            <span className={shared.hudPill}>Question {idx + 1} / {PROMPTS.length} • Sync: {pct}%</span>
            <h3 style={{ fontSize: "1.55rem", color: "#4c0e5e", marginTop: 10 }}>{prompt}</h3>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div style={{ background: "#fff", borderRadius: 16, padding: 14, textAlign: "center", border: "1.5px solid rgba(194,24,91,0.2)" }}>
              <strong style={{ color: "#c2185b", display: "block", marginBottom: 10 }}>
                👰 {brideName}&apos;s Answer
              </strong>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                <button type="button" className={`${shared.tabBtn} ${bridePick === "bride" ? shared.tabBtnActive : ""}`} onClick={() => setBridePick("bride")}>👠 {brideName}</button>
                <button type="button" className={`${shared.tabBtn} ${bridePick === "groom" ? shared.tabBtnActive : ""}`} onClick={() => setBridePick("groom")}>👞 {groomName}</button>
              </div>
            </div>

            <div style={{ background: "#fff", borderRadius: 16, padding: 14, textAlign: "center", border: "1.5px solid rgba(106,27,154,0.2)" }}>
              <strong style={{ color: "#6a1b9a", display: "block", marginBottom: 10 }}>
                🤵 {groomName}&apos;s Answer
              </strong>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                <button type="button" className={`${shared.tabBtn} ${groomPick === "bride" ? shared.tabBtnActive : ""}`} onClick={() => setGroomPick("bride")}>👠 {brideName}</button>
                <button type="button" className={`${shared.tabBtn} ${groomPick === "groom" ? shared.tabBtnActive : ""}`} onClick={() => setGroomPick("groom")}>👞 {groomName}</button>
              </div>
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <button type="button" className={shared.primaryBtn} disabled={!bridePick || !groomPick} onClick={lockIn}>
              Compare Shoes! →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
