"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const PROMPTS = [
  { id: "p1", q: "Ideal Sunday morning together?", options: ["Pancakes in bed", "Sunrise hike", "Late sleep & chai", "Farmers market stroll"] },
  { id: "p2", q: "Go-to late-night craving?", options: ["Warm brownies", "Spicy ramen", "Cheesy pizza", "Ice cream tub"] },
  { id: "p3", q: "Pick a surprise weekend trip:", options: ["Cozy mountain cabin", "Beachside villa", "Art & café city break", "Stargazing desert camp"] },
  { id: "p4", q: "First thing noticed about a partner?", options: ["Warm smile", "Sense of humor", "Kindness to strangers", "Voice & laugh"] },
  { id: "p5", q: "Movie night genre pick?", options: ["Feel-good rom-com", "Mind-bending thriller", "Animated classic", "Nostalgic drama"] },
  { id: "p6", q: "How do you recharge fastest?", options: ["Quiet music & tea", "Long drive", "Talking with loved ones", "Creative hobby"] },
  { id: "p7", q: "Best small gesture of love?", options: ["Handwritten note", "Surprise snack", "Making morning coffee", "Tight silent hug"] },
  { id: "p8", q: "Dream anniversary celebration?", options: ["Candlelight rooftop dinner", "Re-visit first date spot", "Dance party with friends", "Private sunset boat"] },
];

export default function HowWellDoYouKnowMe({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("how-well-do-you-know-me");
  const [phase, setPhase] = useState<"setup" | "partner1" | "curtain" | "partner2" | "result">("setup");
  const [nameA, setNameA] = useState("Partner A");
  const [nameB, setNameB] = useState("Partner B");
  const [idx, setIdx] = useState(0);
  const [secretAnswers, setSecretAnswers] = useState<number[]>([]);
  const [guesses, setGuesses] = useState<number[]>([]);

  const prompt = PROMPTS[idx];

  function pickSecret(optionIdx: number) {
    gameSfx.click();
    const next = [...secretAnswers, optionIdx];
    setSecretAnswers(next);
    if (idx + 1 < PROMPTS.length) {
      setIdx(idx + 1);
    } else {
      setIdx(0);
      setPhase("curtain");
      gameSfx.unlock();
    }
  }

  function pickGuess(optionIdx: number) {
    const isHit = optionIdx === secretAnswers[idx];
    if (isHit) {
      gameSfx.correct();
      if (mp.room) void mp.updateScore(100);
    } else {
      gameSfx.wrong();
    }
    const next = [...guesses, optionIdx];
    setGuesses(next);
    if (idx + 1 < PROMPTS.length) {
      setIdx(idx + 1);
    } else {
      const correctCount = next.filter((g, i) => g === secretAnswers[i]).length;
      const pct = Math.round((correctCount / PROMPTS.length) * 100);
      setPhase("result");
      gameSfx.fanfare();
      triggerConfetti(["#8e24aa", "#d81b60", "#e5bc5b"]);
      onFinish(pct, { completed: true });
    }
  }

  function resetAll() {
    setPhase("setup");
    setIdx(0);
    setSecretAnswers([]);
    setGuesses([]);
  }

  const matches = guesses.filter((g, i) => g === secretAnswers[i]).length;
  const pct = Math.round((matches / PROMPTS.length) * 100);

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel
        gameSlug="how-well-do-you-know-me"
        gameTitle="How Well Do You Know Me?"
        mp={mp}
        onStartMatch={() => void mp.setPhase("playing", 1)}
      />

      {phase === "setup" && (
        <div
          style={{
            background: "linear-gradient(135deg, #f9effc 0%, #fff2f8 100%)",
            borderRadius: 20,
            padding: 24,
            border: "1.5px solid rgba(142,36,170,0.18)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            maxWidth: 560,
            margin: "0 auto",
            width: "100%",
          }}
        >
          <h3 style={{ color: "#4c0e5e", fontSize: "1.35rem" }}>Set Player Names (Pass &amp; Play)</h3>
          <p style={{ fontSize: "0.9rem", color: "#5e446b" }}>
            {nameA} locks in 8 secret answers behind a privacy curtain — then {nameB} predicts each one!
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input className={shared.inputField} value={nameA} onChange={(e) => setNameA(e.target.value)} placeholder="Partner A" />
            <input className={shared.inputField} value={nameB} onChange={(e) => setNameB(e.target.value)} placeholder="Partner B" />
          </div>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setIdx(0);
              setSecretAnswers([]);
              setGuesses([]);
              setPhase("partner1");
            }}
          >
            Start Secret Lock-In ({nameA}) →
          </button>
        </div>
      )}

      {(phase === "partner1" || phase === "partner2") && (
        <motion.div
          key={`${phase}-${idx}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: phase === "partner1" ? "#fff5fa" : "#f4efff",
            border: `2px solid ${phase === "partner1" ? "#d81b60" : "#6a1b9a"}`,
            borderRadius: 22,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div className={shared.hudRow} style={{ background: "#fff" }}>
            <span className={shared.hudPill}>
              {phase === "partner1" ? `🔒 ${nameA}'s Secret Answer` : `🔮 ${nameB}'s Guess`}
            </span>
            <span className={shared.hudPill}>
              Question {idx + 1} / {PROMPTS.length}
            </span>
          </div>

          <h3 style={{ fontSize: "1.45rem", color: "#4c0e5e", textAlign: "center" }}>
            {prompt.q}
          </h3>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            {prompt.options.map((opt, optIdx) => (
              <motion.button
                key={opt}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => (phase === "partner1" ? pickSecret(optIdx) : pickGuess(optIdx))}
                style={{
                  padding: "16px 18px",
                  borderRadius: 16,
                  border: "1.5px solid rgba(110,28,133,0.18)",
                  background: "#fff",
                  color: "#2d0a38",
                  fontWeight: 700,
                  fontSize: "0.96rem",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {opt}
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {phase === "curtain" && (
        <div className={shared.resultCard}>
          <div style={{ fontSize: "3.2rem" }}>🫣🔐</div>
          <h3 className={shared.resultTitle}>{nameA}&apos;s Answers Are Sealed!</h3>
          <p className={shared.resultSub}>
            Hand the device to <strong>{nameB}</strong> — no peeking! Let&apos;s see how closely your minds match.
          </p>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setIdx(0);
              setPhase("partner2");
            }}
          >
            I&apos;m {nameB} — Start Guessing!
          </button>
        </div>
      )}

      {phase === "result" && (
        <div className={shared.gameWrap}>
          <div className={shared.resultCard}>
            <div className={shared.resultEmoji}>{pct >= 75 ? "👑💞" : "💗✨"}</div>
            <h3 className={shared.resultTitle}>
              {nameB} Matched {matches} / {PROMPTS.length}
            </h3>
            <div className={shared.resultScore}>{pct}% Sync</div>
            <p className={shared.resultSub}>
              {pct >= 85
                ? "Telepathic Soulmates! You practically finish each other's sentences."
                : pct >= 60
                ? "Sweet Harmony! You know each other deeply — with a few fun surprises left."
                : "Exciting Discovery Mode! Tonight calls for a cozy Q&A date."}
            </p>
            <div className={shared.resultActions}>
              <button type="button" className={shared.primaryBtn} onClick={resetAll}>
                Swap Roles &amp; Play Again
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {PROMPTS.map((p, i) => {
              const ok = secretAnswers[i] === guesses[i];
              return (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: ok ? "#eaf8f1" : "#fdecef",
                    fontSize: "0.86rem",
                  }}
                >
                  <strong>{ok ? "✓" : "✗"} {p.q}</strong>
                  <span>
                    {nameA}: <b>{p.options[secretAnswers[i]]}</b> • {nameB}: <b>{p.options[guesses[i]]}</b>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
