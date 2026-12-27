"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const WORD_PACKS = [
  { category: "Celebrations", words: ["Wedding Cake", "Confetti Cannon", "Surprise Party", "Disco Ball", "Photo Booth"] },
  { category: "Foods", words: ["Cheese Pizza", "Mango Lassi", "Chocolate Fountain", "Popcorn Bucket", "Sushi Roll"] },
  { category: "Places", words: ["Ferris Wheel", "Airport Lounge", "Beach Bonfire", "Ice Cream Parlor", "Movie Theater"] },
  { category: "Hobbies", words: ["Karaoke Night", "Stargazing", "Board Games", "Baking Cupcakes", "Road Trip"] },
];

export default function ImpostorGame({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("impostor-game");
  const [players, setPlayers] = useState<string[]>(["Aarav", "Ananya", "Kabir", "Meera"]);
  const [newName, setNewName] = useState("");
  const [phase, setPhase] = useState<"setup" | "reveal" | "clues" | "vote" | "result">("setup");
  const [secretCategory, setSecretCategory] = useState("");
  const [secretWord, setSecretWord] = useState("");
  const [impostorIdx, setImpostorIdx] = useState(0);
  const [turnIdx, setTurnIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [clues, setClues] = useState<Array<{ name: string; clue: string }>>([]);
  const [clueInput, setClueInput] = useState("");
  const [votes, setVotes] = useState<Record<number, number>>({});
  const [timer, setTimer] = useState(60);

  useEffect(() => {
    if (phase !== "clues" || timer <= 0) return;
    const t = setInterval(() => setTimer((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [phase, timer]);

  function startMatch() {
    if (players.length < 3) return;
    const pack = WORD_PACKS[Math.floor(Math.random() * WORD_PACKS.length)];
    const word = pack.words[Math.floor(Math.random() * pack.words.length)];
    const imp = Math.floor(Math.random() * players.length);
    setSecretCategory(pack.category);
    setSecretWord(word);
    setImpostorIdx(imp);
    setTurnIdx(0);
    setCardFlipped(false);
    setClues([]);
    setVotes({});
    setTimer(60);
    setPhase("reveal");
    gameSfx.unlock();
    if (mp.room && mp.isHost) {
      void mp.mergeSharedState({ category: pack.category, word, impostorIdx: imp });
      void mp.setPhase("playing", 1);
    }
  }

  function addClue() {
    const clean = clueInput.trim();
    if (!clean) return;
    setClues((prev) => [...prev, { name: players[turnIdx], clue: clean }]);
    setClueInput("");
    gameSfx.click();
    if (turnIdx + 1 < players.length) {
      setTurnIdx(turnIdx + 1);
    } else {
      setPhase("vote");
      setTurnIdx(0);
    }
  }

  function castVote(targetIdx: number) {
    gameSfx.pop();
    setVotes((prev) => ({ ...prev, [targetIdx]: (prev[targetIdx] || 0) + 1 }));
    if (turnIdx + 1 < players.length) {
      setTurnIdx(turnIdx + 1);
    } else {
      setPhase("result");
      const finalVotes: Record<number, number> = {
        ...votes,
        [targetIdx]: (votes[targetIdx] || 0) + 1,
      };
      const top = Object.entries(finalVotes).sort((a, b) => b[1] - a[1])[0];
      const votedOut = top ? Number(top[0]) : -1;
      const crewWon = votedOut === impostorIdx;
      gameSfx.fanfare();
      triggerConfetti(crewWon ? ["#15803d", "#facc15", "#7c3aed"] : ["#be123c", "#4c1d95"]);
      onFinish(crewWon ? 300 : 120, { completed: true });
      if (mp.room) void mp.updateScore(crewWon ? 200 : 50);
    }
  }

  const voteEntries = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const votedOutIdx = voteEntries[0] ? Number(voteEntries[0][0]) : -1;
  const crewWins = votedOutIdx === impostorIdx;

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel
        gameSlug="impostor-game"
        gameTitle="Impostor Game"
        mp={mp}
        onStartMatch={startMatch}
      />

      {phase === "setup" && (
        <div
          style={{
            background: "linear-gradient(135deg, #f4eeff 0%, #fff0f7 100%)",
            borderRadius: 22,
            padding: 22,
            border: "1.5px solid rgba(94,44,165,0.2)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <h3 style={{ color: "#4c1d95", fontSize: "1.35rem" }}>
            🕵️ Assemble Your Squad ({players.length} Players)
          </h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {players.map((p, i) => (
              <span
                key={`${p}-${i}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "#fff",
                  border: "1px solid rgba(94,44,165,0.22)",
                  padding: "6px 12px",
                  borderRadius: 999,
                  fontWeight: 700,
                  fontSize: "0.86rem",
                }}
              >
                {p}
                {players.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setPlayers((arr) => arr.filter((_, idx) => idx !== i))}
                    style={{ border: "none", background: "transparent", cursor: "pointer", color: "#be123c" }}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, maxWidth: 420 }}>
            <input
              className={shared.inputField}
              placeholder="Add player name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && newName.trim()) {
                  setPlayers((arr) => [...arr, newName.trim().slice(0, 18)]);
                  setNewName("");
                }
              }}
            />
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => {
                if (!newName.trim()) return;
                setPlayers((arr) => [...arr, newName.trim().slice(0, 18)]);
                setNewName("");
              }}
            >
              + Add
            </button>
          </div>
          <button type="button" className={shared.primaryBtn} onClick={startMatch} style={{ alignSelf: "flex-start" }}>
            Deal Secret Roles →
          </button>
        </div>
      )}

      {phase === "reveal" && (
        <div
          style={{
            background: "#2e1065",
            color: "#fff",
            borderRadius: 24,
            padding: 30,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
          }}
        >
          <span style={{ fontSize: "0.78rem", letterSpacing: "0.1em", color: "#fde68a", fontWeight: 800 }}>
            PASS THE DEVICE TO
          </span>
          <h3 style={{ fontSize: "1.9rem", color: "#fff" }}>{players[turnIdx]}</h3>

          {!cardFlipped ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setCardFlipped(true);
                gameSfx.click();
              }}
              style={{
                width: 240,
                height: 150,
                borderRadius: 20,
                border: "2px dashed #fde68a",
                background: "rgba(255,255,255,0.12)",
                color: "#fff",
                fontWeight: 800,
                fontSize: "1.05rem",
                cursor: "pointer",
              }}
            >
              🔒 Tap to Peek Secret Role
            </motion.button>
          ) : (
            <motion.div
              initial={{ rotateY: 90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              style={{
                width: 280,
                padding: 20,
                borderRadius: 20,
                background: turnIdx === impostorIdx ? "#be123c" : "#15803d",
                boxShadow: "0 12px 28px rgba(0,0,0,0.28)",
              }}
            >
              <span style={{ fontSize: "2rem" }}>{turnIdx === impostorIdx ? "🕵️" : "🛡️"}</span>
              <h4 style={{ fontSize: "1.35rem", color: "#fff", marginTop: 4 }}>
                {turnIdx === impostorIdx ? "YOU ARE THE IMPOSTOR!" : "CREWMATE"}
              </h4>
              <p style={{ marginTop: 8, fontSize: "0.94rem" }}>
                Category: <strong>{secretCategory}</strong>
              </p>
              <p style={{ fontSize: "1.15rem", fontWeight: 800, marginTop: 4 }}>
                {turnIdx === impostorIdx ? "Blend in — guess the word!" : `Secret Word: ${secretWord}`}
              </p>
            </motion.div>
          )}

          {cardFlipped && (
            <button
              type="button"
              className={shared.primaryBtn}
              style={{ background: "#fde68a", color: "#2e1065" }}
              onClick={() => {
                setCardFlipped(false);
                if (turnIdx + 1 < players.length) {
                  setTurnIdx(turnIdx + 1);
                } else {
                  setTurnIdx(0);
                  setPhase("clues");
                }
              }}
            >
              {turnIdx + 1 < players.length ? "Hide & Pass to Next Player →" : "Hide & Start Clue Round →"}
            </button>
          )}
        </div>
      )}

      {phase === "clues" && (
        <div className={shared.gameWrap}>
          <div className={shared.hudRow}>
            <span className={shared.hudPill}>📂 Category: {secretCategory}</span>
            <span className={shared.hudPill}>⏱ Discussion Timer: {timer}s</span>
            <span className={shared.hudPill}>🗣️ Turn: {players[turnIdx]}</span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              className={shared.inputField}
              style={{ flex: 1, minWidth: 220 }}
              placeholder={`${players[turnIdx]}, enter a clever 1-word clue...`}
              value={clueInput}
              onChange={(e) => setClueInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addClue()}
            />
            <button type="button" className={shared.primaryBtn} onClick={addClue}>
              Submit Clue
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
            {clues.map((c, idx) => (
              <div key={idx} style={{ background: "#f4eeff", padding: 12, borderRadius: 14 }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#5e2ca5" }}>{c.name}</span>
                <strong style={{ display: "block", fontSize: "1.05rem", color: "#2d0a38" }}>&ldquo;{c.clue}&rdquo;</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === "vote" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, textAlign: "center" }}>
          <h3 style={{ fontSize: "1.45rem", color: "#4c1d95" }}>
            🗳️ {players[turnIdx]}, cast your secret vote!
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
            {players.map((p, i) => (
              <button
                key={p}
                type="button"
                disabled={i === turnIdx}
                onClick={() => castVote(i)}
                style={{
                  padding: "16px 12px",
                  borderRadius: 16,
                  border: "2px solid rgba(94,44,165,0.22)",
                  background: i === turnIdx ? "#f3f0f7" : "#fff",
                  fontWeight: 800,
                  cursor: i === turnIdx ? "not-allowed" : "pointer",
                  color: "#4c1d95",
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "result" && (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>{crewWins ? "🎉🛡️" : "🕵️😈"}</div>
          <h3 className={shared.resultTitle}>
            {crewWins ? "Crewmates Caught the Impostor!" : "The Impostor Escaped!"}
          </h3>
          <p className={shared.resultSub}>
            Voted Out: <strong>{players[votedOutIdx] ?? "Nobody"}</strong> • Actual Impostor:{" "}
            <strong>{players[impostorIdx]}</strong> • Secret Word: <strong>{secretWord}</strong>
          </p>
          <button type="button" className={shared.primaryBtn} onClick={startMatch}>
            🔄 Play Another Round
          </button>
        </div>
      )}
    </div>
  );
}
