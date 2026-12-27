"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean; customNote?: string }) => void;
}

interface SecretCard {
  id: string;
  sender: string;
  cipherType: "caesar" | "emoji" | "heart";
  shift: number;
  message: string;
  hint: string;
}

const PRESET_LETTERS: SecretCard[] = [
  {
    id: "l1",
    sender: "Moonlight Note",
    cipherType: "caesar",
    shift: 3,
    message: "YOU ARE MY FAVORITE PLACE",
    hint: "Slide the Caesar dial back by 3 letters.",
  },
  {
    id: "l2",
    sender: "Secret Rose",
    cipherType: "emoji",
    shift: 0,
    message: "LOVE YOU FOREVER",
    hint: "Match each romantic symbol to its alphabet letter.",
  },
  {
    id: "l3",
    sender: "Golden Dusk",
    cipherType: "caesar",
    shift: 5,
    message: "MY HEART CHOSE YOU",
    hint: "Try shifting the dial to -5 until real words appear.",
  },
  {
    id: "l4",
    sender: "Starlight Seal",
    cipherType: "heart",
    shift: 0,
    message: "FOREVER AND ALWAYS",
    hint: "Click every pulsing heart tile in pairs to uncover the note.",
  },
];

const EMOJI_MAP: Record<string, string> = {
  A: "🌹", B: "🎀", C: "🌙", D: "💫", E: "💌", F: "🦋", G: "🌸",
  H: "🍯", I: "✨", J: "🎶", K: "🔑", L: "💗", M: "🍓", N: "☁️",
  O: "💍", P: "🍑", Q: "👑", R: "🌈", S: "⭐", T: "☕", U: "🦄",
  V: "🎻", W: "🌊", X: "🎁", Y: "💛", Z: "🕊️",
};

function caesarTransform(text: string, shift: number): string {
  return text
    .toUpperCase()
    .split("")
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code < 65 || code > 90) return ch;
      const offset = ((code - 65 + shift) % 26 + 26) % 26;
      return String.fromCharCode(65 + offset);
    })
    .join("");
}

export default function SecretLoveMessage({ onFinish }: GameProps) {
  const [mode, setMode] = useState<"decode" | "create">("decode");
  const [letterIdx, setLetterIdx] = useState(0);
  const [dialShift, setDialShift] = useState(0);
  const [guess, setGuess] = useState("");
  const [hintsUsed, setHintsUsed] = useState(0);
  const [score, setScore] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [revealedHearts, setRevealedHearts] = useState<number[]>([]);
  const [customShared, setCustomShared] = useState<SecretCard | null>(null);
  const [done, setDone] = useState(false);

  // Creator state
  const [senderInput, setSenderInput] = useState("Your Secret Admirer");
  const [msgInput, setMsgInput] = useState("Meet me under the stars tonight");
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (hash.startsWith("#msg=")) {
      try {
        const decoded = JSON.parse(decodeURIComponent(atob(hash.slice(5)))) as {
          s?: string;
          m?: string;
        };
        if (decoded.m) {
          setCustomShared({
            id: "custom",
            sender: decoded.s || "Someone Special",
            cipherType: "caesar",
            shift: 4,
            message: decoded.m.toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim().slice(0, 48),
            hint: "Slide the dial to unlock this personal secret note!",
          });
        }
      } catch {
        // Ignore invalid hash
      }
    }
  }, []);

  const letters = customShared ? [customShared, ...PRESET_LETTERS] : PRESET_LETTERS;
  const activeLetter = letters[letterIdx % letters.length];

  const encodedDisplay = useMemo(() => {
    if (activeLetter.cipherType === "caesar") {
      return caesarTransform(activeLetter.message, activeLetter.shift - dialShift);
    }
    if (activeLetter.cipherType === "emoji") {
      return activeLetter.message
        .split("")
        .map((ch) => (ch === " " ? "   " : EMOJI_MAP[ch] || ch))
        .join(" ");
    }
    return activeLetter.message;
  }, [activeLetter, dialShift]);

  const usedEmojiKeys = useMemo(() => {
    if (activeLetter.cipherType !== "emoji") return [];
    const unique = Array.from(
      new Set(activeLetter.message.replace(/[^A-Z]/g, "").split(""))
    ).sort();
    return unique.map((letter) => ({ letter, emoji: EMOJI_MAP[letter] }));
  }, [activeLetter]);

  function handleCheckDecode(overrideText?: string) {
    const candidate = (overrideText ?? (activeLetter.cipherType === "caesar" ? encodedDisplay : guess))
      .toUpperCase()
      .replace(/\s+/g, " ")
      .trim();
    const target = activeLetter.message.toUpperCase().replace(/\s+/g, " ").trim();
    if (candidate === target) {
      gameSfx.unlock();
      triggerConfetti(["#c2185b", "#e5bc5b", "#8e24aa", "#ff80ab"]);
      const earned = Math.max(80, 250 - hintsUsed * 40);
      const nextScore = score + earned;
      setScore(nextScore);
      const nextSolved = solvedIds.includes(activeLetter.id)
        ? solvedIds
        : [...solvedIds, activeLetter.id];
      setSolvedIds(nextSolved);
      setFeedback(`Decoded! +${earned} romance points 💌`);
      if (nextSolved.length >= letters.length) {
        setDone(true);
        onFinish(nextScore, { completed: true });
      }
    } else {
      gameSfx.wrong();
      setFeedback("Not quite unlocked yet — try adjusting the cipher or using a hint!");
    }
  }

  function handleHeartToggle(index: number) {
    if (revealedHearts.includes(index)) return;
    gameSfx.pop();
    const next = [...revealedHearts, index];
    setRevealedHearts(next);
    const letterCount = activeLetter.message.replace(/ /g, "").length;
    if (next.length >= letterCount) {
      handleCheckDecode(activeLetter.message);
    }
  }

  function nextLetter() {
    setLetterIdx((i) => (i + 1) % letters.length);
    setDialShift(0);
    setGuess("");
    setHintsUsed(0);
    setFeedback(null);
    setRevealedHearts([]);
  }

  function buildShareLink() {
    const clean = msgInput.toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim();
    if (!clean) return;
    const token = btoa(encodeURIComponent(JSON.stringify({ s: senderInput.trim(), m: clean })));
    const url = `${window.location.origin}/games/secret-love-message#msg=${token}`;
    setShareUrl(url);
    gameSfx.correct();
  }

  if (done) {
    return (
      <div className={shared.resultCard}>
        <div className={shared.resultEmoji}>💌✨</div>
        <h2 className={shared.resultTitle}>All Secret Letters Decoded!</h2>
        <div className={shared.resultScore}>{score} pts</div>
        <p className={shared.resultSub}>
          You cracked every cipher and unlocked all hidden love messages. Want to seal your own secret note for someone special?
        </p>
        <div className={shared.resultActions}>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setDone(false);
              setMode("create");
            }}
          >
            Create a Secret Note
          </button>
          <button
            type="button"
            className={shared.secondaryBtn}
            onClick={() => {
              setDone(false);
              setScore(0);
              setSolvedIds([]);
              setLetterIdx(0);
              setDialShift(0);
              setGuess("");
              setHintsUsed(0);
              setFeedback(null);
              setRevealedHearts([]);
            }}
          >
            Play Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          <button
            type="button"
            className={`${shared.tabBtn} ${mode === "decode" ? shared.tabBtnActive : ""}`}
            onClick={() => setMode("decode")}
          >
            🔓 Decode Letters ({solvedIds.length}/{letters.length})
          </button>
          <button
            type="button"
            className={`${shared.tabBtn} ${mode === "create" ? shared.tabBtnActive : ""}`}
            onClick={() => setMode("create")}
          >
            ✍️ Seal Your Own Note
          </button>
        </div>
        <div className={shared.hudGroup}>
          <span className={shared.hudPill}>💖 Score: {score}</span>
        </div>
      </div>

      {mode === "create" ? (
        <div
          style={{
            background: "linear-gradient(135deg, #fff5f9 0%, #f8effc 100%)",
            border: "1.5px solid rgba(194,24,91,0.2)",
            borderRadius: 20,
            padding: 22,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <h3 style={{ color: "#9c1c6b", fontSize: "1.3rem" }}>Seal a Cipher Love Letter</h3>
          <p style={{ fontSize: "0.9rem", color: "#5e446b" }}>
            Write a sweet secret message (letters & spaces). We&apos;ll encode it inside a shareable link your partner can crack with the Caesar dial!
          </p>
          <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
            <input
              className={shared.inputField}
              value={senderInput}
              onChange={(e) => setSenderInput(e.target.value)}
              placeholder="From (e.g. Your Secret Admirer)"
              maxLength={32}
            />
            <textarea
              className={shared.textareaField}
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Your hidden romantic message..."
              maxLength={48}
            />
            <button type="button" className={shared.primaryBtn} onClick={buildShareLink}>
              🔐 Generate Secret Cipher Link
            </button>
          </div>
          {shareUrl && (
            <div
              style={{
                background: "#fff",
                border: "1px dashed #c2185b",
                borderRadius: 14,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: "0.84rem", color: "#9c1c6b" }}>
                Share this link so they can decode it:
              </strong>
              <code style={{ fontSize: "0.78rem", wordBreak: "break-all", color: "#4c0e5e" }}>
                {shareUrl}
              </code>
              <button
                type="button"
                className={shared.secondaryBtn}
                onClick={() => {
                  void navigator.clipboard?.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
              >
                {copied ? "Copied Link! ✓" : "Copy Secret Link"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            background: "linear-gradient(145deg, #fff6f9 0%, #fef9ef 100%)",
            border: "2px solid rgba(201,150,54,0.32)",
            borderRadius: 22,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#c2185b",
                }}
              >
                Letter {letterIdx + 1} of {letters.length} •{" "}
                {activeLetter.cipherType === "caesar"
                  ? "Caesar Dial Cipher"
                  : activeLetter.cipherType === "emoji"
                  ? "Emoji Symbol Cipher"
                  : "Heart Tap Unseal"}
              </span>
              <h3 style={{ fontSize: "1.45rem", color: "#4c0e5e", marginTop: 2 }}>
                From: {activeLetter.sender}
              </h3>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className={shared.secondaryBtn}
                onClick={() => {
                  setHintsUsed((h) => h + 1);
                  setFeedback(`Hint: ${activeLetter.hint}`);
                }}
              >
                💡 Hint
              </button>
              <button type="button" className={shared.secondaryBtn} onClick={nextLetter}>
                Next Letter →
              </button>
            </div>
          </div>

          {activeLetter.cipherType === "caesar" && (
            <>
              <motion.div
                key={dialShift}
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
                style={{
                  background: "#fff",
                  borderRadius: 16,
                  padding: "24px 18px",
                  border: "1.5px solid rgba(156,28,107,0.18)",
                  textAlign: "center",
                  fontFamily: "ui-monospace, Menlo, monospace",
                  fontSize: "clamp(1.1rem, 2.5vw, 1.55rem)",
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: "#4c0e5e",
                  boxShadow: "inset 0 2px 8px rgba(76,14,94,0.06)",
                }}
              >
                {encodedDisplay}
              </motion.div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <label style={{ fontWeight: 700, fontSize: "0.9rem", color: "#6e1c85" }}>
                  Rotate Caesar Decoder Dial: Shift {dialShift >= 0 ? `+${dialShift}` : dialShift}
                </label>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  value={dialShift}
                  onChange={(e) => {
                    setDialShift(Number(e.target.value));
                    gameSfx.tick();
                  }}
                  style={{ width: "min(440px, 100%)", accentColor: "#c2185b" }}
                />
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    className={shared.secondaryBtn}
                    onClick={() => setDialShift((s) => Math.max(-12, s - 1))}
                  >
                    − 1
                  </button>
                  <button
                    type="button"
                    className={shared.primaryBtn}
                    onClick={() => handleCheckDecode()}
                  >
                    🔓 Unlock Letter
                  </button>
                  <button
                    type="button"
                    className={shared.secondaryBtn}
                    onClick={() => setDialShift((s) => Math.min(12, s + 1))}
                  >
                    + 1
                  </button>
                </div>
              </div>
            </>
          )}

          {activeLetter.cipherType === "emoji" && (
            <>
              <div
                style={{
                  background: "#fff",
                  borderRadius: 16,
                  padding: "20px 14px",
                  textAlign: "center",
                  fontSize: "1.65rem",
                  lineHeight: 1.8,
                  border: "1.5px solid rgba(156,28,107,0.18)",
                }}
              >
                {encodedDisplay}
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {usedEmojiKeys.map((pair) => (
                  <span
                    key={pair.letter}
                    style={{
                      background: "#fff",
                      border: "1px solid rgba(156,28,107,0.2)",
                      borderRadius: 10,
                      padding: "4px 10px",
                      fontSize: "0.86rem",
                      fontWeight: 700,
                    }}
                  >
                    {pair.emoji} = {pair.letter}
                  </span>
                ))}
              </div>

              <div style={{ display: "flex", gap: 10, maxWidth: 520, margin: "0 auto", width: "100%" }}>
                <input
                  className={shared.inputField}
                  value={guess}
                  onChange={(e) => setGuess(e.target.value.toUpperCase())}
                  placeholder="Type the decoded love message..."
                />
                <button
                  type="button"
                  className={shared.primaryBtn}
                  onClick={() => handleCheckDecode()}
                >
                  Check
                </button>
              </div>
            </>
          )}

          {activeLetter.cipherType === "heart" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
              <p style={{ fontSize: "0.9rem", color: "#6e1c85", fontWeight: 600 }}>
                Tap every wax heart seal below to unveil the secret phrase letter by letter!
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
                {activeLetter.message.split("").map((ch, idx) => {
                  if (ch === " ") {
                    return <span key={idx} style={{ width: 18 }} />;
                  }
                  const isOpen = revealedHearts.includes(idx);
                  return (
                    <motion.button
                      key={idx}
                      type="button"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleHeartToggle(idx)}
                      style={{
                        width: 46,
                        height: 52,
                        borderRadius: 12,
                        border: isOpen ? "2px solid #c2185b" : "2px solid #e5bc5b",
                        background: isOpen ? "#fff" : "linear-gradient(135deg, #c2185b, #8e24aa)",
                        color: isOpen ? "#4c0e5e" : "#fff",
                        fontWeight: 800,
                        fontSize: "1.25rem",
                        cursor: "pointer",
                        boxShadow: "0 4px 12px rgba(156,28,107,0.18)",
                      }}
                    >
                      {isOpen ? ch : "❤"}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={
                feedback.startsWith("Decoded")
                  ? shared.feedbackGood
                  : feedback.startsWith("Hint")
                  ? shared.feedbackWarn
                  : shared.feedbackBad
              }
              style={{ textAlign: "center" }}
            >
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
