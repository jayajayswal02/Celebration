"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const BOARD_CATS = [
  {
    name: "Pop Culture",
    clues: [
      { pts: 100, q: "Which yellow cartoon family lives in Springfield?", a: "The Simpsons" },
      { pts: 200, q: "Who sang the global hit 'Shake It Off'?", a: "Taylor Swift" },
      { pts: 300, q: "Name the snowy kingdom in Frozen.", a: "Arendelle" },
    ],
  },
  {
    name: "World Food",
    clues: [
      { pts: 100, q: "Which country is famous for inventing sushi?", a: "Japan" },
      { pts: 200, q: "Main ingredient in classic guacamole?", a: "Avocado" },
      { pts: 300, q: "French crescent-shaped flaky pastry?", a: "Croissant" },
    ],
  },
  {
    name: "Celebrations",
    clues: [
      { pts: 100, q: "What do you blow out after making a birthday wish?", a: "Candles" },
      { pts: 200, q: "Festival of Colors celebrated across India?", a: "Holi" },
      { pts: 300, q: "What flower bouquet is traditionally tossed at weddings?", a: "Bridal Bouquet" },
    ],
  },
];

export default function TeamQuizBattle({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("team-quiz-battle");
  const [teams, setTeams] = useState([
    { name: "Team Spark", emoji: "⚡", score: 0 },
    { name: "Team Velvet", emoji: "👑", score: 0 },
    { name: "Team Fiesta", emoji: "🎊", score: 0 },
  ]);
  const [used, setUsed] = useState<string[]>([]);
  const [active, setActive] = useState<{ cat: number; clue: number; key: string; double: boolean } | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);

  const totalTiles = BOARD_CATS.length * 3;
  const finished = used.length >= totalTiles;

  function openTile(cat: number, clue: number) {
    const key = `${cat}-${clue}`;
    if (used.includes(key)) return;
    gameSfx.click();
    setActive({ cat, clue, key, double: key === "1-2" || key === "2-1" });
    setShowAnswer(false);
  }

  function awardTeam(teamIdx: number | null) {
    if (!active) return;
    const basePts = BOARD_CATS[active.cat].clues[active.clue].pts;
    const pts = active.double ? basePts * 2 : basePts;
    let nextTeams = teams;
    if (teamIdx !== null) {
      gameSfx.correct();
      nextTeams = teams.map((t, i) => (i === teamIdx ? { ...t, score: t.score + pts } : t));
      setTeams(nextTeams);
      if (mp.room) void mp.updateScore(pts);
    }
    const nextUsed = [...used, active.key];
    setUsed(nextUsed);
    setActive(null);
    setShowAnswer(false);
    if (nextUsed.length >= totalTiles) {
      gameSfx.fanfare();
      triggerConfetti(["#5b21b6", "#f59e0b", "#ec4899"]);
      onFinish(Math.max(...nextTeams.map((t) => t.score)), { completed: true });
    }
  }

  const winner = [...teams].sort((a, b) => b.score - a.score)[0];

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="team-quiz-battle" gameTitle="Team Quiz Battle" mp={mp} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
        {teams.map((t, i) => (
          <div
            key={i}
            style={{
              background: "#f4efff",
              border: "2px solid rgba(91,33,182,0.2)",
              borderRadius: 16,
              padding: 12,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "1.4rem" }}>{t.emoji}</div>
            <input
              value={t.name}
              onChange={(e) => setTeams((arr) => arr.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))}
              style={{ border: "none", background: "transparent", textAlign: "center", fontWeight: 800, color: "#4c1d95", width: "100%" }}
            />
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#7c3aed" }}>{t.score}</div>
          </div>
        ))}
      </div>

      {finished ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🏆🎊</div>
          <h3 className={shared.resultTitle}>Champions: {winner.emoji} {winner.name}!</h3>
          <div className={shared.resultScore}>{winner.score} pts</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setUsed([]);
              setTeams((arr) => arr.map((t) => ({ ...t, score: 0 })));
            }}
          >
            Reset Board
          </button>
        </div>
      ) : active ? (
        <div style={{ background: "#2e1065", color: "#fff", borderRadius: 22, padding: 28, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          {active.double && (
            <span style={{ background: "#facc15", color: "#2e1065", fontWeight: 800, fontSize: "0.78rem", padding: "4px 12px", borderRadius: 999 }}>
              ⭐ DAILY DOUBLE (2× POINTS)!
            </span>
          )}
          <span style={{ fontSize: "0.85rem", opacity: 0.85 }}>
            {BOARD_CATS[active.cat].name} • {BOARD_CATS[active.cat].clues[active.clue].pts * (active.double ? 2 : 1)} pts
          </span>
          <h3 style={{ color: "#fff", fontSize: "1.5rem", maxWidth: 560 }}>
            {BOARD_CATS[active.cat].clues[active.clue].q}
          </h3>
          {showAnswer ? (
            <div style={{ background: "rgba(255,255,255,0.16)", padding: "10px 20px", borderRadius: 14, fontWeight: 800, color: "#fde68a", fontSize: "1.2rem" }}>
              Answer: {BOARD_CATS[active.cat].clues[active.clue].a}
            </div>
          ) : (
            <button type="button" className={shared.primaryBtn} style={{ background: "#fde68a", color: "#2e1065" }} onClick={() => setShowAnswer(true)}>
              Reveal Answer
            </button>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
            {teams.map((t, i) => (
              <button key={i} type="button" className={shared.primaryBtn} onClick={() => awardTeam(i)}>
                +{t.emoji} {t.name}
              </button>
            ))}
            <button type="button" className={shared.secondaryBtn} onClick={() => awardTeam(null)}>
              No Points
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${BOARD_CATS.length}, 1fr)`, gap: 10 }}>
          {BOARD_CATS.map((cat, ci) => (
            <div key={cat.name} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ background: "#4c1d95", color: "#fff", fontWeight: 800, padding: "12px 8px", borderRadius: 14, textAlign: "center", fontSize: "0.9rem" }}>
                {cat.name}
              </div>
              {cat.clues.map((clue, qi) => {
                const isUsed = used.includes(`${ci}-${qi}`);
                return (
                  <button
                    key={clue.pts}
                    type="button"
                    disabled={isUsed}
                    onClick={() => openTile(ci, qi)}
                    style={{
                      padding: "24px 8px",
                      borderRadius: 14,
                      border: "none",
                      background: isUsed ? "#ede9fe" : "linear-gradient(135deg, #6d28d9, #9333ea)",
                      color: isUsed ? "#a78bfa" : "#fde68a",
                      fontSize: "1.4rem",
                      fontWeight: 800,
                      cursor: isUsed ? "default" : "pointer",
                    }}
                  >
                    {isUsed ? "—" : clue.pts}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
