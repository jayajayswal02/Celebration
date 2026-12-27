"use client";

import React, { useRef, useState } from "react";
import { gameSfx, triggerConfetti } from "@/lib/games/sound";
import shared from "../shared-game.module.css";

interface GameProps {
  onFinish: (score: number, options?: { completed?: boolean }) => void;
}

const SKINS = ["#ffdbac", "#f1c27d", "#e0ac69", "#c68642", "#8d5524"];
const HAIR_COLORS = ["#2d1b18", "#5c3317", "#c99636", "#b31d6b", "#4f46e5", "#0d9488"];
const OUTFITS = ["#6e1c85", "#db2777", "#0284c7", "#15803d", "#ea580c", "#1e293b"];
const BACKDROPS = ["#fce7f3", "#e0f2fe", "#fef3c7", "#ede9fe", "#dcfce7"];

export default function CreateYourAvatar({ onFinish }: GameProps) {
  const [skin, setSkin] = useState(SKINS[1]);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [hairStyle, setHairStyle] = useState(0); // 0..2
  const [outfit, setOutfit] = useState(OUTFITS[0]);
  const [bg, setBg] = useState(BACKDROPS[0]);
  const [glasses, setGlasses] = useState(false);
  const [hat, setHat] = useState<"none" | "party" | "crown">("party");
  const [smile, setSmile] = useState(0); // 0: happy, 1: grin, 2: wink
  const [nameTag, setNameTag] = useState("My Avatar");
  const svgRef = useRef<SVGSVGElement | null>(null);

  function randomize() {
    setSkin(SKINS[Math.floor(Math.random() * SKINS.length)]);
    setHairColor(HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)]);
    setHairStyle(Math.floor(Math.random() * 3));
    setOutfit(OUTFITS[Math.floor(Math.random() * OUTFITS.length)]);
    setBg(BACKDROPS[Math.floor(Math.random() * BACKDROPS.length)]);
    setGlasses(Math.random() > 0.5);
    setHat((["none", "party", "crown"] as const)[Math.floor(Math.random() * 3)]);
    setSmile(Math.floor(Math.random() * 3));
    gameSfx.pop();
  }

  function downloadAvatar() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, 512, 512);
        const a = document.createElement("a");
        a.download = `${nameTag.replace(/\s+/g, "-").toLowerCase() || "avatar"}.png`;
        a.href = c.toDataURL("image/png");
        a.click();
        gameSfx.fanfare();
        triggerConfetti(["#e65100", "#ec4899", "#facc15"]);
        onFinish(200, { completed: true });
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className={shared.gameWrap}>
      <div className={shared.hudRow}>
        <input className={shared.inputField} style={{ maxWidth: 240 }} value={nameTag} onChange={(e) => setNameTag(e.target.value)} placeholder="Avatar nickname" />
        <div className={shared.hudGroup}>
          <button type="button" className={shared.secondaryBtn} onClick={randomize}>
            🎲 Surprise Me
          </button>
          <button type="button" className={shared.primaryBtn} onClick={downloadAvatar}>
            ⬇ Save Avatar PNG
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 22, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ width: 270, height: 270, borderRadius: 28, overflow: "hidden", border: "4px solid #fff", boxShadow: "0 18px 36px rgba(76,14,94,0.16)" }}>
            <svg ref={svgRef} viewBox="0 0 240 240" width="270" height="270">
              <rect width="240" height="240" fill={bg} />
              <circle cx="120" cy="120" r="96" fill="#ffffff" opacity="0.45" />
              {/* shoulders */}
              <path d="M44,240 Q120,164 196,240 Z" fill={outfit} />
              {/* back hair for style 2 */}
              {hairStyle === 2 && <ellipse cx="120" cy="116" rx="64" ry="68" fill={hairColor} />}
              {/* ears */}
              <circle cx="68" cy="116" r="13" fill={skin} />
              <circle cx="172" cy="116" r="13" fill={skin} />
              {/* neck & head */}
              <rect x="106" y="156" width="28" height="26" rx="8" fill={skin} />
              <ellipse cx="120" cy="116" rx="50" ry="56" fill={skin} />
              {/* blush */}
              <ellipse cx="89" cy="126" rx="10" ry="6" fill="#ff8fab" opacity="0.45" />
              <ellipse cx="151" cy="126" rx="10" ry="6" fill="#ff8fab" opacity="0.45" />
              {/* top hair */}
              {hairStyle === 0 && <path d="M68,108 Q74,50 120,52 Q166,50 172,108 Q152,82 120,86 Q88,82 68,108 Z" fill={hairColor} />}
              {hairStyle === 1 && <path d="M66,112 Q80,42 120,48 Q162,40 174,112 L156,74 L132,88 L112,70 L90,88 Z" fill={hairColor} />}
              {hairStyle === 2 && <path d="M68,106 Q75,52 120,52 Q165,52 172,106 Q142,84 120,82 Q98,84 68,106 Z" fill={hairColor} />}
              {/* eyes */}
              <circle cx="99" cy="112" r="6" fill="#2d0a38" />
              {smile === 2 ? (
                <path d="M134,112 Q142,104 150,112" fill="none" stroke="#2d0a38" strokeWidth="4" strokeLinecap="round" />
              ) : (
                <circle cx="141" cy="112" r="6" fill="#2d0a38" />
              )}
              {/* glasses */}
              {glasses && (
                <g fill="none" stroke="#1e293b" strokeWidth="3.5">
                  <circle cx="99" cy="112" r="14" />
                  <circle cx="141" cy="112" r="14" />
                  <line x1="113" y1="112" x2="127" y2="112" />
                </g>
              )}
              {/* mouth */}
              {smile === 0 && <path d="M104,138 Q120,152 136,138" fill="none" stroke="#9f1239" strokeWidth="4" strokeLinecap="round" />}
              {smile === 1 && <path d="M102,136 Q120,158 138,136 Z" fill="#fff" stroke="#9f1239" strokeWidth="3" />}
              {smile === 2 && <path d="M106,138 Q120,150 134,138" fill="none" stroke="#9f1239" strokeWidth="4" strokeLinecap="round" />}
              {/* hats */}
              {hat === "party" && (
                <g>
                  <polygon points="100,66 120,18 140,66" fill="#ec4899" />
                  <circle cx="120" cy="16" r="7" fill="#facc15" />
                </g>
              )}
              {hat === "crown" && (
                <polygon points="88,68 96,36 112,54 120,30 128,54 144,36 152,68" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
              )}
            </svg>
          </div>
          <strong style={{ color: "#4c0e5e" }}>{nameTag}</strong>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <strong style={{ fontSize: "0.82rem", color: "#5e446b" }}>Skin Tone</strong>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              {SKINS.map((c) => (
                <button key={c} type="button" onClick={() => setSkin(c)} style={{ width: 32, height: 32, borderRadius: "50%", background: c, border: skin === c ? "3px solid #4c0e5e" : "1.5px solid #ccc", cursor: "pointer" }} />
              ))}
            </div>
          </div>
          <div>
            <strong style={{ fontSize: "0.82rem", color: "#5e446b" }}>Hair Color &amp; Style</strong>
            <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
              {HAIR_COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setHairColor(c)} style={{ width: 30, height: 30, borderRadius: "50%", background: c, border: hairColor === c ? "3px solid #4c0e5e" : "1.5px solid #ccc", cursor: "pointer" }} />
              ))}
              {["Wave", "Spiky", "Long"].map((label, i) => (
                <button key={label} type="button" className={`${shared.tabBtn} ${hairStyle === i ? shared.tabBtnActive : ""}`} onClick={() => setHairStyle(i)}>{label}</button>
              ))}
            </div>
          </div>
          <div>
            <strong style={{ fontSize: "0.82rem", color: "#5e446b" }}>Outfit &amp; Backdrop</strong>
            <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
              {OUTFITS.map((c) => (
                <button key={c} type="button" onClick={() => setOutfit(c)} style={{ width: 30, height: 30, borderRadius: 8, background: c, border: outfit === c ? "3px solid #4c0e5e" : "1.5px solid #ccc", cursor: "pointer" }} />
              ))}
              {BACKDROPS.map((c) => (
                <button key={c} type="button" onClick={() => setBg(c)} style={{ width: 30, height: 30, borderRadius: "50%", background: c, border: bg === c ? "3px solid #4c0e5e" : "1.5px solid #ccc", cursor: "pointer" }} />
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className={`${shared.tabBtn} ${glasses ? shared.tabBtnActive : ""}`} onClick={() => setGlasses((g) => !g)}>👓 Glasses</button>
            {(["none", "party", "crown"] as const).map((h) => (
              <button key={h} type="button" className={`${shared.tabBtn} ${hat === h ? shared.tabBtnActive : ""}`} onClick={() => setHat(h)}>
                {h === "none" ? "No Hat" : h === "party" ? "🎉 Party Hat" : "👑 Crown"}
              </button>
            ))}
            {["Happy", "Grin", "Wink"].map((label, i) => (
              <button key={label} type="button" className={`${shared.tabBtn} ${smile === i ? shared.tabBtnActive : ""}`} onClick={() => setSmile(i)}>{label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
