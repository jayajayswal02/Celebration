"use client";

import React, { useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const DESTINATIONS = [
  { id: "santorini", name: "Santorini, Greece", emoji: "🏛️", code: "JTR", color: "#1d4ed8" },
  { id: "kyoto", name: "Kyoto, Japan", emoji: "⛩️", code: "KIX", color: "#be123c" },
  { id: "alps", name: "Swiss Alps", emoji: "🏔️", code: "ZRH", color: "#0f766e" },
  { id: "bali", name: "Ubud, Bali", emoji: "🌴", code: "DPS", color: "#15803d" },
];

const CATEGORIES = [
  {
    key: "stay",
    title: "Dream Stay",
    options: [
      { id: "boutique", label: "Cozy Boutique Loft", cost: 15, vibe: "cozy" },
      { id: "cliff", label: "Cliffside Infinity Villa", cost: 35, vibe: "lux" },
      { id: "cabin", label: "Glass Forest Cabin", cost: 25, vibe: "nature" },
    ],
  },
  {
    key: "dining",
    title: "Signature Dining",
    options: [
      { id: "street", label: "Night-Market Food Crawl", cost: 10, vibe: "adventure" },
      { id: "rooftop", label: "Candlelight Rooftop Chef Table", cost: 30, vibe: "lux" },
      { id: "picnic", label: "Sunset Vineyard Picnic", cost: 20, vibe: "cozy" },
    ],
  },
  {
    key: "activity",
    title: "Main Adventure",
    options: [
      { id: "sail", label: "Private Sunset Sail", cost: 25, vibe: "lux" },
      { id: "hike", label: "Secret Waterfall Hike", cost: 15, vibe: "nature" },
      { id: "cook", label: "Local Cooking Class", cost: 20, vibe: "cozy" },
    ],
  },
  {
    key: "keepsake",
    title: "Souvenir Ritual",
    options: [
      { id: "film", label: "Disposable Film Camera Pack", cost: 10, vibe: "cozy" },
      { id: "spa", label: "Couples Aromatherapy Spa", cost: 25, vibe: "lux" },
      { id: "journal", label: "Custom Scrapbook Stamps", cost: 15, vibe: "adventure" },
    ],
  },
];

export default function BuildOurDreamTrip({ onFinish }: GameProps) {
  const [destIdx, setDestIdx] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({
    stay: "boutique",
    dining: "picnic",
    activity: "cook",
    keepsake: "film",
  });
  const [travelers, setTravelers] = useState("Aarav & Ananya");
  const [booked, setBooked] = useState(false);

  const dest = DESTINATIONS[destIdx];
  const budget = 100;

  const chosenItems = CATEGORIES.map((cat) => {
    const opt = cat.options.find((o) => o.id === picks[cat.key]) ?? cat.options[0];
    return { cat: cat.title, ...opt };
  });

  const totalCost = chosenItems.reduce((sum, i) => sum + i.cost, 0);
  const remaining = budget - totalCost;
  const overBudget = remaining < 0;

  const vibes = chosenItems.map((i) => i.vibe);
  const cozyCount = vibes.filter((v) => v === "cozy").length;
  const luxCount = vibes.filter((v) => v === "lux").length;
  const comboBadge =
    luxCount >= 3
      ? "💎 Royal Escape Combo (+150)"
      : cozyCount >= 3
      ? "☕ Soft Aesthetic Duo (+150)"
      : "✨ Balanced Explorer Mix (+100)";

  function handleBook() {
    if (overBudget) {
      gameSfx.wrong();
      return;
    }
    const score = 300 + (luxCount >= 3 || cozyCount >= 3 ? 150 : 100) + remaining * 2;
    setBooked(true);
    gameSfx.fanfare();
    triggerConfetti([dest.color, "#e5bc5b", "#ff80ab"]);
    onFinish(score, { completed: true });
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <div className={shared.tabRow}>
          {DESTINATIONS.map((d, i) => (
            <button
              key={d.id}
              type="button"
              className={`${shared.tabBtn} ${destIdx === i ? shared.tabBtnActive : ""}`}
              onClick={() => {
                setDestIdx(i);
                setBooked(false);
                gameSfx.click();
              }}
            >
              {d.emoji} {d.name}
            </button>
          ))}
        </div>
        <span
          className={shared.hudPill}
          style={{
            background: overBudget ? "#fdecef" : "#eaf8f1",
            color: overBudget ? "#be123c" : "#15803d",
          }}
        >
          ⭐ Budget Left: {remaining} / {budget}
        </span>
      </div>

      {booked ? (
        <div
          style={{
            background: "#fff",
            border: "2.5px dashed #c99636",
            borderRadius: 24,
            overflow: "hidden",
            maxWidth: 660,
            margin: "0 auto",
            width: "100%",
            boxShadow: "0 18px 40px rgba(76,14,94,0.16)",
          }}
        >
          <div
            style={{
              background: `linear-gradient(135deg, ${dest.color}, #6e1c85)`,
              color: "#fff",
              padding: "18px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <span style={{ fontSize: "0.72rem", letterSpacing: "0.14em", opacity: 0.85 }}>
                DREAM TRIP BOARDING PASS
              </span>
              <h3 style={{ fontSize: "1.6rem", color: "#fff" }}>
                HOME ✈ {dest.code}
              </h3>
            </div>
            <span style={{ fontSize: "2.6rem" }}>{dest.emoji}</span>
          </div>
          <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <div>
                <span style={{ fontSize: "0.72rem", color: "#7c6788", fontWeight: 700 }}>TRAVELERS</span>
                <p style={{ fontWeight: 800, color: "#4c0e5e" }}>{travelers || "Two Dreamers"}</p>
              </div>
              <div>
                <span style={{ fontSize: "0.72rem", color: "#7c6788", fontWeight: 700 }}>SYNERGY BONUS</span>
                <p style={{ fontWeight: 800, color: "#c2185b" }}>{comboBadge}</p>
              </div>
              <div>
                <span style={{ fontSize: "0.72rem", color: "#7c6788", fontWeight: 700 }}>COINS USED</span>
                <p style={{ fontWeight: 800, color: "#15803d" }}>{totalCost} / {budget}</p>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
              {chosenItems.map((it) => (
                <div key={it.cat} style={{ background: "#faf3f8", padding: 10, borderRadius: 12 }}>
                  <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#7c6788" }}>{it.cat}</span>
                  <strong style={{ display: "block", fontSize: "0.88rem", color: "#4c0e5e" }}>{it.label}</strong>
                </div>
              ))}
            </div>
            <div style={{ textAlign: "center", marginTop: 6 }}>
              <button type="button" className={shared.secondaryBtn} onClick={() => setBooked(false)}>
                Edit Itinerary
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div style={{ maxWidth: 360 }}>
            <input
              className={shared.inputField}
              value={travelers}
              onChange={(e) => setTravelers(e.target.value)}
              placeholder="Traveler names (e.g. Aarav & Ananya)"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
            {CATEGORIES.map((cat) => (
              <div
                key={cat.key}
                style={{
                  background: "#faf3f8",
                  borderRadius: 18,
                  padding: 14,
                  border: "1px solid rgba(110,28,133,0.12)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <strong style={{ fontSize: "0.9rem", color: "#4c0e5e" }}>{cat.title}</strong>
                {cat.options.map((opt) => {
                  const active = picks[cat.key] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        gameSfx.click();
                        setPicks((p) => ({ ...p, [cat.key]: opt.id }));
                      }}
                      style={{
                        textAlign: "left",
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: active ? `2px solid ${dest.color}` : "1px solid rgba(110,28,133,0.15)",
                        background: active ? "#fff" : "rgba(255,255,255,0.65)",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: "0.84rem", fontWeight: 700, color: "#2d0a38" }}>
                        {opt.label}
                      </span>
                      <span style={{ fontSize: "0.78rem", fontWeight: 800, color: dest.color }}>
                        {opt.cost}★
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <span className={overBudget ? shared.feedbackBad : shared.feedbackGood}>
              {overBudget ? `Over budget by ${Math.abs(remaining)}★ — swap one option!` : `Active Bonus: ${comboBadge}`}
            </span>
            <button type="button" className={shared.primaryBtn} disabled={overBudget} onClick={handleBook}>
              🎫 Issue Boarding Pass
            </button>
          </div>
        </>
      )}
    </div>
  );
}
