"use client";

import React, { useEffect, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

interface QItem {
  q: string;
  options: string[];
  ans: number;
}

const DEFAULT_Q: QItem[] = [
  { q: "What is the Birthday Star's ultimate comfort food?", options: ["Truffle Pasta", "Warm Pizza", "Spicy Noodles", "Chocolate Cake"], ans: 1 },
  { q: "Which birthday gift would make them smile biggest?", options: ["Surprise Trip", "Concert Tickets", "Handwritten Scrapbook", "Cozy Spa Day"], ans: 0 },
  { q: "How do they secretly feel about surprise parties?", options: ["Love them!", "Only with close friends", "Prefer cozy dinners", "Bring extra cake"], ans: 1 },
  { q: "Go-to karaoke song energy?", options: ["90s throwback anthem", "Dramatic power ballad", "Upbeat pop hit", "Cheering from the sofa"], ans: 2 },
  { q: "If they had 1 extra hour every day, they'd...", options: ["Sleep happily", "Travel more", "Create art/music", "Eat dessert"], ans: 0 },
];

export default function BirthdayPersonQuiz({ onFinish }: GameProps) {
  const [mode, setMode] = useState<"play" | "edit">("play");
  const [starName, setStarName] = useState("Birthday Star");
  const [questions, setQuestions] = useState<QItem[]>(DEFAULT_Q);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash.startsWith("#bquiz=")) {
      try {
        const parsed = JSON.parse(decodeURIComponent(atob(window.location.hash.slice(7)))) as {
          n?: string;
          q?: QItem[];
        };
        if (parsed.n) setStarName(parsed.n);
        if (Array.isArray(parsed.q) && parsed.q.length > 0) setQuestions(parsed.q);
      } catch {
        // Ignore invalid hash
      }
    }
  }, []);

  const current = questions[idx % questions.length];

  function choose(optIdx: number) {
    if (picked !== null) return;
    setPicked(optIdx);
    const ok = optIdx === current.ans;
    if (ok) {
      gameSfx.correct();
      setScore((s) => s + 100);
    } else {
      gameSfx.wrong();
    }
    setTimeout(() => {
      setPicked(null);
      if (idx + 1 >= questions.length) {
        setDone(true);
        gameSfx.fanfare();
        triggerConfetti(["#f59e0b", "#db2777", "#7e22ce"]);
        onFinish(score + (ok ? 100 : 0), { completed: true });
      } else {
        setIdx((i) => i + 1);
      }
    }, 800);
  }

  function makeShareLink() {
    const token = btoa(encodeURIComponent(JSON.stringify({ n: starName, q: questions })));
    const url = `${window.location.origin}/games/birthday-person-quiz#bquiz=${token}`;
    setShareUrl(url);
    void navigator.clipboard?.writeText(url);
    gameSfx.unlock();
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          <button type="button" className={`${shared.tabBtn} ${mode === "play" ? shared.tabBtnActive : ""}`} onClick={() => setMode("play")}>
            🎁 Play Quiz
          </button>
          <button type="button" className={`${shared.tabBtn} ${mode === "edit" ? shared.tabBtnActive : ""}`} onClick={() => setMode("edit")}>
            ✍️ Customize for {starName}
          </button>
        </div>
        <span className={shared.hudPill}>🎉 Score: {score}</span>
      </div>

      {mode === "edit" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <input className={shared.inputField} value={starName} onChange={(e) => setStarName(e.target.value)} placeholder="Birthday person's name" />
          {questions.slice(0, 3).map((item, qi) => (
            <div key={qi} style={{ background: "#fff8eb", borderRadius: 16, padding: 14, border: "1px solid rgba(217,119,6,0.2)", display: "flex", flexDirection: "column", gap: 8 }}>
              <input
                className={shared.inputField}
                value={item.q}
                onChange={(e) => setQuestions((arr) => arr.map((x, idx) => (idx === qi ? { ...x, q: e.target.value } : x)))}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {item.options.map((opt, oi) => (
                  <div key={oi} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      type="radio"
                      checked={item.ans === oi}
                      onChange={() => setQuestions((arr) => arr.map((x, idx) => (idx === qi ? { ...x, ans: oi } : x)))}
                    />
                    <input
                      className={shared.inputField}
                      value={opt}
                      onChange={(e) =>
                        setQuestions((arr) =>
                          arr.map((x, idx) =>
                            idx === qi ? { ...x, options: x.options.map((o, oIdx) => (oIdx === oi ? e.target.value : o)) } : x
                          )
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button type="button" className={shared.primaryBtn} onClick={makeShareLink} style={{ alignSelf: "flex-start" }}>
            🔗 Copy Shareable Birthday Quiz Link
          </button>
          {shareUrl && <div className={shared.feedbackGood}>Copied custom quiz link! Share it with guests.</div>}
        </div>
      ) : done ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🎂👑</div>
          <h3 className={shared.resultTitle}>Superstar Fan of {starName}!</h3>
          <div className={shared.resultScore}>{score} / {questions.length * 100}</div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setIdx(0);
              setScore(0);
              setDone(false);
            }}
          >
            Play Again
          </button>
        </div>
      ) : (
        <div style={{ background: "linear-gradient(135deg, #fff8eb, #fff0f6)", borderRadius: 22, padding: 24, border: "2px solid rgba(217,119,6,0.22)", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ textAlign: "center" }}>
            <span className={shared.hudPill}>Gift Question {idx + 1} / {questions.length}</span>
            <h3 style={{ fontSize: "1.45rem", color: "#4c0e5e", marginTop: 10 }}>{current.q}</h3>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            {current.options.map((opt, oi) => {
              const isSel = picked === oi;
              const isRight = oi === current.ans;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => choose(oi)}
                  style={{
                    padding: "18px 14px",
                    borderRadius: 16,
                    border: picked !== null ? (isRight ? "2.5px solid #15803d" : isSel ? "2.5px solid #be123c" : "1.5px solid #eee") : "2px solid rgba(217,119,6,0.28)",
                    background: picked !== null ? (isRight ? "#eaf8f1" : isSel ? "#fdecef" : "#fff") : "#fff",
                    fontWeight: 800,
                    color: "#4c0e5e",
                    cursor: "pointer",
                  }}
                >
                  🎁 {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
