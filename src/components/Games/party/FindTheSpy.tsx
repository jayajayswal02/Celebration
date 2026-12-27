"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import { useMultiplayerRoom } from "@/lib/games/useMultiplayerRoom";
import { MultiplayerPanel } from "../MultiplayerPanel";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const LOCATIONS = [
  { name: "Wedding Cruise", emoji: "🚢", roles: ["Captain", "DJ", "Bride's Cousin", "Chef", "Florist"] },
  { name: "Moon Base", emoji: "🌕", roles: ["Commander", "Botanist", "Rover Mechanic", "Medic", "Astronomer"] },
  { name: "Carnival", emoji: "🎡", roles: ["Magician", "Ticket Seller", "Acrobat", "Cotton Candy Vendor", "Photographer"] },
  { name: "Grand Library", emoji: "📚", roles: ["Archivist", "Student", "Author", "Security Guard", "Rare Book Dealer"] },
  { name: "Submarine", emoji: "🤿", roles: ["Navigator", "Sonar Tech", "Cook", "Engineer", "Marine Biologist"] },
  { name: "Film Studio", emoji: "🎬", roles: ["Director", "Stunt Double", "Makeup Artist", "Boom Mic", "Lead Actor"] },
];

const QUESTIONS = [
  "What do you hear right now?",
  "What are you wearing on your feet?",
  "What smell hits you first here?",
  "Can kids visit this place alone?",
  "What's the busiest hour here?",
  "What would you buy or grab here?",
];

export default function FindTheSpy({ onFinish }: GameProps) {
  const mp = useMultiplayerRoom("find-the-spy");
  const [agents, setAgents] = useState(["Agent Ava", "Agent Leo", "Agent Mia", "Agent Raj"]);
  const [newAgent, setNewAgent] = useState("");
  const [phase, setPhase] = useState<"setup" | "deal" | "interrogate" | "reveal">("setup");
  const [locIdx, setLocIdx] = useState(0);
  const [spyIdx, setSpyIdx] = useState(0);
  const [dealIdx, setDealIdx] = useState(0);
  const [peeked, setPeeked] = useState(false);
  const [promptQ, setPromptQ] = useState(QUESTIONS[0]);
  const [guessedSpy, setGuessedSpy] = useState<number | null>(null);

  const location = LOCATIONS[locIdx];

  function startMission() {
    setLocIdx(Math.floor(Math.random() * LOCATIONS.length));
    setSpyIdx(Math.floor(Math.random() * agents.length));
    setDealIdx(0);
    setPeeked(false);
    setGuessedSpy(null);
    setPhase("deal");
    gameSfx.unlock();
  }

  function accuse(idx: number) {
    setGuessedSpy(idx);
    setPhase("reveal");
    const caught = idx === spyIdx;
    gameSfx.fanfare();
    triggerConfetti(caught ? ["#15803d", "#fde68a"] : ["#be123c", "#4c1d95"]);
    onFinish(caught ? 350 : 120, { completed: true });
    if (mp.room) void mp.updateScore(caught ? 180 : 40);
  }

  return (
    <div className={shared.gameWrap}>
      <MultiplayerPanel gameSlug="find-the-spy" gameTitle="Find the Spy" mp={mp} onStartMatch={startMission} />

      {phase === "setup" && (
        <div style={{ background: "#f1ecfc", borderRadius: 20, padding: 22, display: "flex", flexDirection: "column", gap: 14 }}>
          <h3 style={{ color: "#4c1d95" }}>🕶️ Secret Agent Roster ({agents.length})</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {agents.map((a, i) => (
              <span key={`${a}-${i}`} className={shared.hudPill}>
                {a}
                {agents.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setAgents((arr) => arr.filter((_, idx) => idx !== i))}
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
              placeholder="Add agent name..."
              value={newAgent}
              onChange={(e) => setNewAgent(e.target.value)}
            />
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => {
                if (!newAgent.trim()) return;
                setAgents((arr) => [...arr, newAgent.trim().slice(0, 18)]);
                setNewAgent("");
              }}
            >
              + Add
            </button>
          </div>
          <button type="button" className={shared.primaryBtn} onClick={startMission} style={{ alignSelf: "flex-start" }}>
            Distribute Dossiers →
          </button>
        </div>
      )}

      {phase === "deal" && (
        <div style={{ background: "#1e1b4b", color: "#fff", borderRadius: 22, padding: 28, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: "0.78rem", color: "#fde68a", fontWeight: 800 }}>CLASSIFIED DOSSIER FOR</span>
          <h3 style={{ color: "#fff", fontSize: "1.8rem" }}>{agents[dealIdx]}</h3>
          {!peeked ? (
            <button
              type="button"
              className={shared.primaryBtn}
              style={{ background: "#fde68a", color: "#1e1b4b" }}
              onClick={() => {
                setPeeked(true);
                gameSfx.click();
              }}
            >
              🔍 Open Dossier
            </button>
          ) : (
            <div style={{ background: dealIdx === spyIdx ? "#9f1239" : "#15803d", padding: "18px 24px", borderRadius: 18, maxWidth: 320 }}>
              {dealIdx === spyIdx ? (
                <>
                  <h4 style={{ color: "#fff", fontSize: "1.35rem" }}>🕶️ YOU ARE THE SPY</h4>
                  <p style={{ marginTop: 6, fontSize: "0.9rem" }}>Listen carefully and figure out the secret location without getting caught!</p>
                </>
              ) : (
                <>
                  <h4 style={{ color: "#fff", fontSize: "1.35rem" }}>{location.emoji} {location.name}</h4>
                  <p style={{ marginTop: 6, fontSize: "0.92rem" }}>
                    Your Role: <strong>{location.roles[dealIdx % location.roles.length]}</strong>
                  </p>
                </>
              )}
            </div>
          )}
          {peeked && (
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => {
                setPeeked(false);
                if (dealIdx + 1 < agents.length) setDealIdx(dealIdx + 1);
                else setPhase("interrogate");
              }}
            >
              {dealIdx + 1 < agents.length ? "Seal & Pass Next →" : "Begin Interrogation →"}
            </button>
          )}
        </div>
      )}

      {phase === "interrogate" && (
        <div className={shared.gameWrap}>
          <div style={{ background: "#f5f3ff", padding: 18, borderRadius: 18, textAlign: "center", border: "1.5px solid rgba(76,29,149,0.2)" }}>
            <span style={{ fontSize: "0.74rem", fontWeight: 800, color: "#4c1d95" }}>INTERROGATION PROMPT</span>
            <h3 style={{ color: "#2e1065", fontSize: "1.3rem", marginTop: 4 }}>&ldquo;{promptQ}&rdquo;</h3>
            <button
              type="button"
              className={shared.secondaryBtn}
              style={{ marginTop: 10 }}
              onClick={() => setPromptQ(QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)])}
            >
              🎲 Spin New Question
            </button>
          </div>

          <div>
            <strong style={{ fontSize: "0.84rem", color: "#4c1d95" }}>Possible Locations (Spy Checklist):</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              {LOCATIONS.map((l) => (
                <span key={l.name} className={shared.hudPill}>{l.emoji} {l.name}</span>
              ))}
            </div>
          </div>

          <div>
            <strong style={{ fontSize: "0.88rem", color: "#be123c" }}>Accuse the Spy:</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginTop: 8 }}>
              {agents.map((a, idx) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => accuse(idx)}
                  style={{ padding: 14, borderRadius: 14, border: "2px solid rgba(190,18,60,0.22)", background: "#fff", fontWeight: 800, color: "#4c1d95", cursor: "pointer" }}
                >
                  🚨 {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === "reveal" && (
        <div className={shared.resultCard}>
          <div className={shared.resultEmoji}>{guessedSpy === spyIdx ? "🎉🕶️" : "🕵️💨"}</div>
          <h3 className={shared.resultTitle}>
            {guessedSpy === spyIdx ? "Spy Unmasked!" : "Wrong Agent Accused!"}
          </h3>
          <p className={shared.resultSub}>
            Actual Spy: <strong>{agents[spyIdx]}</strong> • Secret Location: <strong>{location.emoji} {location.name}</strong>
          </p>
          <button type="button" className={shared.primaryBtn} onClick={startMission}>
            New Mission
          </button>
        </div>
      )}
    </div>
  );
}
