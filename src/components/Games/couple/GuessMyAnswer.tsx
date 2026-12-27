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

interface DeckCard {
  prompt: string;
  trueAnswer: string;
  bluffs: [string, string];
  deck: "cozy" | "adventure" | "foodie";
}

const DECK_CARDS: DeckCard[] = [
  { deck: "cozy", prompt: "If I suddenly had a free rainy evening, I'd choose...", trueAnswer: "Hot cocoa & mystery audiobook", bluffs: ["Reorganizing my closet", "Watching stand-up clips"] },
  { deck: "cozy", prompt: "The fastest way to make me laugh?", trueAnswer: "Dramatic terrible impressions", bluffs: ["Dad jokes from 1998", "Cute clumsy pet videos"] },
  { deck: "adventure", prompt: "My dream bucket-list thrill is...", trueAnswer: "Hot-air balloon at sunrise", bluffs: ["Bungee jumping off a bridge", "Midnight kayak under stars"] },
  { deck: "adventure", prompt: "If our flight got delayed 6 hours, I would...", trueAnswer: "Rate every café pastry in the terminal", bluffs: ["Nap across three chairs immediately", "Befriend the nearest stray traveler"] },
  { deck: "foodie", prompt: "My unbeatable comfort meal is...", trueAnswer: "Crispy garlic noodles & iced tea", bluffs: ["Loaded truffle nachos", "Butter croissant & cappuccino"] },
  { deck: "foodie", prompt: "Pineapple on pizza verdict?", trueAnswer: "Secretly love it with chili flakes!", bluffs: ["Absolutely illegal forever", "Only if I'm starving"] },
];

export default function GuessMyAnswer({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("guess-my-answer");
  const [deckFilter, setDeckFilter] = useState<"all" | "cozy" | "adventure" | "foodie">("all");
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const deck = deckFilter === "all" ? DECK_CARDS : DECK_CARDS.filter((c) => c.deck === deckFilter);
  const card = deck[idx % deck.length];
  const shuffledChoices = [card.trueAnswer, card.bluffs[0], card.bluffs[1]].sort(
    (a, b) => a.length - b.length || a.localeCompare(b)
  );

  function chooseAnswer(choice: string) {
    if (revealed) return;
    setSelected(choice);
    setRevealed(true);
    if (choice === card.trueAnswer) {
      gameSfx.correct();
      const nextStreak = streak + 1;
      const gain = 100 + (nextStreak - 1) * 25;
      setStreak(nextStreak);
      setScore((s) => s + gain);
      if (mp.room) void mp.updateScore(gain);
    } else {
      gameSfx.wrong();
      setStreak(0);
    }
  }

  function handleNext() {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      gameSfx.fanfare();
      triggerConfetti(["#a21caf", "#e5bc5b", "#ff80ab"]);
      onFinish(score, { completed: true });
    } else {
      setIdx(idx + 1);
      setSelected(null);
      setRevealed(false);
    }
  }

  function restart() {
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setScore(0);
    setStreak(0);
    setFinished(false);
  }

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="guess-my-answer" gameTitle="Guess My Answer" mp={mp} />

      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {(["all", "cozy", "adventure", "foodie"] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`${shared.tabBtn} ${deckFilter === d ? shared.tabBtnActive : ""}`}
              onClick={() => {
                setDeckFilter(d);
                restart();
              }}
            >
              {d === "all" ? "✨ All Decks" : d === "cozy" ? "☕ Cozy" : d === "adventure" ? "🌍 Adventure" : "🍜 Foodie"}
            </button>
          ))}
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>🔥 Streak: {streak}</span>
          <span className={shared.hudPill}>💖 Score: {score}</span>
        </div>
      </div>

      {finished ? (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>🃏✨</div>
          <h3 className={shared.resultTitle}>Mind-Reader Round Complete!</h3>
          <div className={shared.resultScore}>{score} pts</div>
          <p className={shared.resultSub}>
            You saw straight through the bluffs and flipped every card!
          </p>
          <button type="button" className={shared.primaryBtn} onClick={restart}>
            Play Another Deck
          </button>
        </div>
      ) : (
        <div
          style={{
            background: "linear-gradient(145deg, #fdf2fe 0%, #fff6fa 100%)",
            border: "2px solid rgba(162,28,175,0.22)",
            borderRadius: 22,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <span style={{ fontSize: "0.76rem", fontWeight: 800, color: "#a21caf", letterSpacing: "0.08em" }}>
              CARD {idx + 1} OF {deck.length} • 1 REAL ANSWER, 2 BLUFFS
            </span>
            <h3 style={{ fontSize: "1.45rem", color: "#4c0e5e", marginTop: 6 }}>{card.prompt}</h3>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
            {shuffledChoices.map((choice) => {
              const isTrue = choice === card.trueAnswer;
              const isPicked = selected === choice;
              return (
                <motion.button
                  key={choice}
                  type="button"
                  whileHover={!revealed ? { y: -4 } : undefined}
                  whileTap={!revealed ? { scale: 0.97 } : undefined}
                  onClick={() => chooseAnswer(choice)}
                  style={{
                    minHeight: 118,
                    borderRadius: 18,
                    padding: 16,
                    border: revealed
                      ? isTrue
                        ? "2.5px solid #15803d"
                        : isPicked
                        ? "2.5px solid #be123c"
                        : "1.5px solid rgba(110,28,133,0.12)"
                      : "2px solid rgba(162,28,175,0.22)",
                    background: revealed
                      ? isTrue
                        ? "#eaf8f1"
                        : isPicked
                        ? "#fdecef"
                        : "#f8f4fa"
                      : "#fff",
                    cursor: revealed ? "default" : "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    fontWeight: 700,
                    fontSize: "0.94rem",
                    color: "#2d0a38",
                    boxShadow: "0 8px 20px rgba(76,14,94,0.06)",
                  }}
                >
                  <span style={{ fontSize: "1.35rem" }}>
                    {revealed ? (isTrue ? "💖 REAL!" : "😜 BLUFF") : "🃏"}
                  </span>
                  <span>{choice}</span>
                </motion.button>
              );
            })}
          </div>

          {revealed && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <span className={selected === card.trueAnswer ? shared.feedbackGood : shared.feedbackWarn}>
                {selected === card.trueAnswer
                  ? "Bullseye! You spotted the real answer ✨"
                  : `Fooled by the bluff! The real answer was "${card.trueAnswer}".`}
              </span>
              <button type="button" className={shared.primaryBtn} onClick={handleNext}>
                {idx + 1 >= deck.length ? "See Final Score →" : "Next Card →"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
