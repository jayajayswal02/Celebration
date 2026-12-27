"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const STORIES = [
  {
    couple: "Maya & Arjun",
    chapters: [
      { id: "c1", order: 1, text: "Reached for the very last mango tart at a bookstore café." },
      { id: "c2", order: 2, text: "Got stuck on a broken Ferris wheel during a rainstorm." },
      { id: "c3", order: 3, text: "Adopted a chaotic golden retriever named Waffle." },
      { id: "c4", order: 4, text: "Proposed using a custom crossword puzzle at sunrise." },
    ],
    endingQ: "What hilarious surprise happened right after the proposal?",
    endings: [
      "Waffle jumped into the fountain trying to chase a duck!",
      "They accidentally dropped the cake into the neighbor's yard.",
      "A street band started playing 'Happy Birthday' instead.",
    ],
    ans: 0,
  },
  {
    couple: "Chloe & Dev",
    chapters: [
      { id: "d1", order: 1, text: "Swapped phones by mistake at the airport coffee counter." },
      { id: "d2", order: 2, text: "Turned the return meetup into a 5-hour dinner." },
      { id: "d3", order: 3, text: "Learned to bake sourdough together every Saturday." },
      { id: "d4", order: 4, text: "Tied the knot beneath glowing garden fairy lights." },
    ],
    endingQ: "What was written on their custom wedding napkins?",
    endings: [
      "Thanks for swapping phones!",
      "No refunds after midnight!",
      "Please pass the sourdough!",
    ],
    ans: 0,
  },
];

export default function GuessTheLoveStory({ onFinish }: GameProps) {
  const [sIdx, setSIdx] = useState(0);
  const [pool, setPool] = useState(() => [...STORIES[0].chapters].sort(() => Math.random() - 0.5));
  const [placed, setPlaced] = useState<typeof STORIES[0]["chapters"]>([]);
  const [phase, setPhase] = useState<"order" | "ending" | "done">("order");
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const story = STORIES[sIdx];

  function addChapter(ch: typeof story.chapters[0]) {
    gameSfx.click();
    setPool((p) => p.filter((x) => x.id !== ch.id));
    setPlaced((p) => [...p, ch]);
  }

  function verifyOrder() {
    const right = placed.filter((c, i) => c.order === i + 1).length;
    const pts = right * 60;
    setScore((s) => s + pts);
    gameSfx.coin();
    setFeedback(`${right}/4 chapters in exact order! (+${pts} pts) — Now guess the true twist ending!`);
    setPhase("ending");
  }

  function pickEnding(idx: number) {
    const ok = idx === story.ans;
    const bonus = ok ? 150 : 0;
    const nextScore = score + bonus;
    setScore(nextScore);
    if (ok) gameSfx.correct();
    else gameSfx.wrong();

    if (sIdx + 1 >= STORIES.length) {
      setPhase("done");
      gameSfx.fanfare();
      triggerConfetti(["#a16207", "#f5db8c", "#c2185b"]);
      onFinish(nextScore, { completed: true });
    } else {
      const nextIdx = sIdx + 1;
      setSIdx(nextIdx);
      setPool([...STORIES[nextIdx].chapters].sort(() => Math.random() - 0.5));
      setPlaced([]);
      setPhase("order");
      setFeedback(ok ? "Right ending! Sealed with gold! Next couple loaded." : "Plot twist! Next couple loaded.");
    }
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <span className={shared.hudPill}>📖 Story {sIdx + 1} / {STORIES.length}: {story.couple}</span>
        <span className={shared.hudPill}>🏆 {score} pts</span>
      </div>

      {phase === "done" ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>📖💍</div>
          <h3 className={shared.resultTitle}>Royal Storybook Complete!</h3>
          <div className={shared.resultScore}>{score} pts</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setSIdx(0);
              setPool([...STORIES[0].chapters].sort(() => Math.random() - 0.5));
              setPlaced([]);
              setScore(0);
              setPhase("order");
              setFeedback(null);
            }}
          >
            Read Again
          </button>
        </div>
      ) : phase === "order" ? (
        <>
          <div style={{ background: "#fef8ec", borderRadius: 18, padding: 16, border: "2px dashed #c99636", minHeight: 110, display: "flex", flexDirection: "column", gap: 8 }}>
            <strong style={{ fontSize: "0.78rem", color: "#a16207" }}>TAP CHAPTERS BELOW IN CHRONOLOGICAL ORDER</strong>
            {placed.map((ch, i) => (
              <div key={ch.id} style={{ background: "#fff", padding: "10px 12px", borderRadius: 12, fontSize: "0.9rem", fontWeight: 600 }}>
                <strong>#{i + 1}:</strong> {ch.text}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {pool.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={shared.secondaryBtn}
                style={{ textAlign: "left", justifyContent: "flex-start", borderRadius: 14, padding: "12px 14px" }}
                onClick={() => addChapter(ch)}
              >
                ➕ {ch.text}
              </button>
            ))}
          </div>

          {placed.length === story.chapters.length && (
            <button type="button" className={shared.primaryBtn} onClick={verifyOrder} style={{ alignSelf: "center" }}>
              Check Chapter Order →
            </button>
          )}
        </>
      ) : (
        <div style={{ background: "#fef8ec", borderRadius: 22, padding: 24, border: "2px solid #e5bc5b", textAlign: "center", display: "flex", flexDirection: "column", gap: 14 }}>
          <h3 style={{ color: "#4c0e5e", fontSize: "1.4rem" }}>{story.endingQ}</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {story.endings.map((end, i) => (
              <button key={end} type="button" className={shared.secondaryBtn} style={{ padding: "14px", borderRadius: 14 }} onClick={() => pickEnding(i)}>
                {end}
              </button>
            ))}
          </div>
        </div>
      )}

      {feedback && <div className={shared.feedbackGood}>{feedback}</div>}
    </div>
  );
}
