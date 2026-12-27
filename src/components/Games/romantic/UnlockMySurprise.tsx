"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const SYMBOL_POOL = ["🌹", "🌙", "💎", "🔑"];
const TARGET_SYMBOLS = ["🌙", "🌹", "🔑", "💎"];
const TARGET_DIAL = [2, 1, 4];

const VOUCHERS = [
  "🌅 Golden-Hour Picnic Date for Two",
  "🍫 Midnight Dessert & Movie Marathon",
  "💌 Handwritten Love Letter + Long Drive",
  "☕ Surprise Breakfast-in-Bed Coupon",
];

export default function UnlockMySurprise({ onFinish }: GameProps) {
  const [stage, setStage] = useState(0); // 0: symbols, 1: dial, 2: ribbon, 3: wax seal, 4: unlocked
  const [symbolSeq, setSymbolSeq] = useState<string[]>([]);
  const [dial, setDial] = useState([0, 0, 0]);
  const [ribbonPull, setRibbonPull] = useState(0);
  const [waxHold, setWaxHold] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [voucher, setVoucher] = useState(VOUCHERS[0]);
  const holdRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setVoucher(VOUCHERS[Math.floor(Math.random() * VOUCHERS.length)]);
    return () => {
      if (holdRef.current) clearInterval(holdRef.current);
    };
  }, []);

  function pressSymbol(sym: string) {
    gameSfx.click();
    const next = [...symbolSeq, sym].slice(-4);
    setSymbolSeq(next);
    if (next.length === 4) {
      if (next.every((s, i) => s === TARGET_SYMBOLS[i])) {
        gameSfx.unlock();
        setFeedback("Lock 1 opened! The silver hasp clicked free ✨");
        setTimeout(() => {
          setFeedback(null);
          setStage(1);
        }, 700);
      } else {
        gameSfx.wrong();
        setFeedback("Close! Read the poem clue again and try the 4-symbol order.");
        setTimeout(() => setSymbolSeq([]), 450);
      }
    }
  }

  function spinDial(index: number) {
    gameSfx.tick();
    setDial((prev) => {
      const copy = [...prev];
      copy[index] = (copy[index] + 1) % 10;
      return copy;
    });
  }

  function checkDial() {
    if (dial.every((d, i) => d === TARGET_DIAL[i])) {
      gameSfx.unlock();
      setFeedback("Lock 2 opened! Only a silk ribbon remains 🎀");
      setTimeout(() => {
        setFeedback(null);
        setStage(2);
      }, 700);
    } else {
      gameSfx.wrong();
      setFeedback("Hmm, the brass dial resists! Check the clue numbers carefully.");
    }
  }

  function handleRibbonChange(val: number) {
    setRibbonPull(val);
    if (val >= 95 && stage === 2) {
      gameSfx.unlock();
      setFeedback("The satin ribbon slipped free! One final wax seal...");
      setTimeout(() => {
        setFeedback(null);
        setStage(3);
      }, 500);
    }
  }

  function startWaxHold() {
    if (holdRef.current) clearInterval(holdRef.current);
    holdRef.current = setInterval(() => {
      setWaxHold((prev) => {
        const next = prev + 6;
        if (next >= 100) {
          if (holdRef.current) clearInterval(holdRef.current);
          gameSfx.fanfare();
          triggerConfetti(["#ad1457", "#f5db8c", "#ff80ab", "#6e1c85"]);
          setStage(4);
          onFinish(400, { completed: true });
          return 100;
        }
        return next;
      });
    }, 55);
  }

  function stopWaxHold() {
    if (holdRef.current) {
      clearInterval(holdRef.current);
      holdRef.current = null;
    }
    if (stage === 3 && waxHold < 100) {
      setWaxHold((prev) => Math.max(0, prev - 10));
    }
  }

  if (stage === 4) {
    return (
      <div className={shared.resultCard}>
        <motion.div
          initial={{ scale: 0.5, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          style={{ fontSize: "4rem" }}
        >
          🎁💖
        </motion.div>
        <h2 className={shared.resultTitle}>Surprise Unlocked!</h2>
        <div
          style={{
            background: "#fff",
            border: "2px dashed #c99636",
            borderRadius: 18,
            padding: "18px 26px",
            maxWidth: 460,
            boxShadow: "0 12px 30px rgba(173,20,87,0.12)",
          }}
        >
          <span style={{ fontSize: "0.75rem", fontWeight: 800, color: "#c99636", letterSpacing: "0.1em" }}>
            GOLDEN LOVE VOUCHER
          </span>
          <h3 style={{ marginTop: 6, color: "#4c0e5e", fontSize: "1.35rem" }}>{voucher}</h3>
          <p style={{ marginTop: 6, fontSize: "0.86rem", color: "#5e446b" }}>
            Redeemable anytime for smiles, hugs, and unforgettable memories!
          </p>
        </div>
        <div className={shared.resultActions}>
          <button
            type="button"
            className={shared.primaryBtn}
            onClick={() => {
              setStage(0);
              setSymbolSeq([]);
              setDial([0, 0, 0]);
              setRibbonPull(0);
              setWaxHold(0);
              setVoucher(VOUCHERS[Math.floor(Math.random() * VOUCHERS.length)]);
            }}
          >
            Re-Lock & Play Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.hudGroup}>
          {["Symbol Padlock", "Rotary Dial", "Silk Ribbon", "Wax Seal"].map((label, i) => (
            <span
              key={label}
              className={shared.hudPill}
              style={{
                background: i < stage ? "#eaf8f1" : i === stage ? "#ad1457" : "#fff",
                color: i < stage ? "#15803d" : i === stage ? "#fff" : "#7c6788",
                borderColor: i === stage ? "#ad1457" : undefined,
              }}
            >
              {i < stage ? "✓" : i + 1}. {label}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          background: "linear-gradient(155deg, #3b0d47 0%, #6d145c 60%, #9b2260 100%)",
          borderRadius: 24,
          padding: "30px 22px",
          color: "#fff",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          boxShadow: "0 18px 40px rgba(59,13,71,0.28)",
        }}
      >
        {stage === 0 && (
          <>
            <span style={{ fontSize: "2.4rem" }}>🔒</span>
            <h3 style={{ color: "#f5db8c", fontSize: "1.45rem" }}>Stage 1: The Enchanted Symbol Lock</h3>
            <p style={{ maxWidth: 460, fontSize: "0.94rem", opacity: 0.92 }}>
              Clue: &ldquo;First rises the <strong>Moon</strong>, then blooms a <strong>Rose</strong>, turn the golden <strong>Key</strong>, to claim the <strong>Diamond</strong> heart.&rdquo;
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.14)",
                    border: "2px solid #f5db8c",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.6rem",
                  }}
                >
                  {symbolSeq[slot] || "·"}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
              {SYMBOL_POOL.map((sym) => (
                <motion.button
                  key={sym}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => pressSymbol(sym)}
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 18,
                    border: "2px solid rgba(255,255,255,0.45)",
                    background: "rgba(255,255,255,0.16)",
                    fontSize: "2rem",
                    cursor: "pointer",
                  }}
                >
                  {sym}
                </motion.button>
              ))}
            </div>
          </>
        )}

        {stage === 1 && (
          <>
            <span style={{ fontSize: "2.4rem" }}>⚙️</span>
            <h3 style={{ color: "#f5db8c", fontSize: "1.45rem" }}>Stage 2: The Brass Combination Dial</h3>
            <p style={{ maxWidth: 460, fontSize: "0.94rem", opacity: 0.92 }}>
              Clue: &ldquo;<strong>2</strong> beating hearts, <strong>1</strong> shared destiny, <strong>4</strong> seasons of laughter.&rdquo;
            </p>
            <div style={{ display: "flex", gap: 16 }}>
              {dial.map((num, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => spinDial(idx)}
                  style={{
                    width: 74,
                    height: 92,
                    borderRadius: 16,
                    background: "linear-gradient(180deg, #fff5d6, #e5bc5b)",
                    color: "#3b0d47",
                    border: "3px solid #fff",
                    fontSize: "2.4rem",
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 10px 20px rgba(0,0,0,0.22)",
                  }}
                >
                  {num}
                </button>
              ))}
            </div>
            <button type="button" className={shared.primaryBtn} onClick={checkDial} style={{ background: "#e5bc5b", color: "#3b0d47" }}>
              Turn Brass Key
            </button>
          </>
        )}

        {stage === 2 && (
          <>
            <span style={{ fontSize: "2.4rem" }}>🎀</span>
            <h3 style={{ color: "#f5db8c", fontSize: "1.45rem" }}>Stage 3: Untie the Silk Ribbon</h3>
            <p style={{ fontSize: "0.94rem", opacity: 0.92 }}>
              Slide the golden ribbon all the way to the right to slip off the bow!
            </p>
            <div style={{ width: "min(440px, 100%)", padding: "14px 0" }}>
              <input
                type="range"
                min={0}
                max={100}
                value={ribbonPull}
                onChange={(e) => handleRibbonChange(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#f5db8c", height: 14, cursor: "grab" }}
              />
              <div style={{ marginTop: 8, fontWeight: 700, color: "#f5db8c" }}>
                Unwrapped: {ribbonPull}%
              </div>
            </div>
          </>
        )}

        {stage === 3 && (
          <>
            <span style={{ fontSize: "2.4rem" }}>🕯️</span>
            <h3 style={{ color: "#f5db8c", fontSize: "1.45rem" }}>Final Stage: Break the Wax Seal</h3>
            <p style={{ fontSize: "0.94rem", opacity: 0.92 }}>
              Press and <strong>hold</strong> the royal wax seal until it cracks open!
            </p>
            <motion.button
              type="button"
              onMouseDown={startWaxHold}
              onMouseUp={stopWaxHold}
              onMouseLeave={stopWaxHold}
              onTouchStart={startWaxHold}
              onTouchEnd={stopWaxHold}
              whileTap={{ scale: 0.94 }}
              style={{
                width: 132,
                height: 132,
                borderRadius: "50%",
                border: "4px solid #f5db8c",
                background: `conic-gradient(#f5db8c ${waxHold}%, #9b1d45 ${waxHold}%)`,
                color: "#fff",
                fontSize: "2.8rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 14px 32px rgba(0,0,0,0.3)",
              }}
            >
              <span
                style={{
                  width: 108,
                  height: 108,
                  borderRadius: "50%",
                  background: "#b91c4a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                💗
              </span>
            </motion.button>
            <span style={{ fontWeight: 800, color: "#f5db8c" }}>{waxHold}% cracked</span>
          </>
        )}

        {feedback && (
          <div style={{ background: "rgba(255,255,255,0.16)", padding: "8px 16px", borderRadius: 999, fontWeight: 700, fontSize: "0.88rem" }}>
            {feedback}
          </div>
        )}
      </div>
    </div>
  );
}
