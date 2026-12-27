"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import { getCategoryById, getGamesByCategory } from "@/lib/games/catalog";
import { useGameProgress } from "@/lib/games/storage";
import { gameSfx, isSoundMuted, setSoundMuted } from "@/lib/games/sound";
import type { GameDefinition } from "@/lib/games/types";
import styles from "./GameShell.module.css";

interface GameShellProps {
  game: GameDefinition;
  children: (ctx: {
    started: boolean;
    onStart: () => void;
    onFinish: (score: number, options?: { completed?: boolean; customNote?: string }) => void;
    onResetToIntro: () => void;
    bestScore: number;
    plays: number;
  }) => React.ReactNode;
}

export function GameShell({ game, children }: GameShellProps) {
  const category = getCategoryById(game.categoryId);
  const related = getGamesByCategory(game.categoryId)
    .filter((g) => g.slug !== game.slug)
    .slice(0, 4);
  const { progress, hydrated, recordResult } = useGameProgress(game.slug);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(isSoundMuted());
  }, []);

  function toggleSound() {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) gameSfx.click();
  }

  function handleStart() {
    gameSfx.click();
    setStarted(true);
  }

  return (
    <div
      className={styles.pageWrap}
      style={
        {
          "--game-accent": game.accent,
          "--game-tint": game.surfaceTint,
          "--cat-gradient": category.gradient,
        } as React.CSSProperties
      }
    >
      <div className={`ct-container ${styles.inner}`}>
        <div className={styles.topBar}>
          <div className={styles.breadcrumbs}>
            <Link href="/games" className={styles.backLink}>
              <ArrowBackIcon fontSize="small" />
              <span>All Games</span>
            </Link>
            <span className={styles.crumbSep}>/</span>
            <Link
              href={`/games?category=${category.id}`}
              className={styles.crumbCat}
            >
              <span>{category.emoji}</span>
              <span>{category.name}</span>
            </Link>
          </div>

          <div className={styles.topStats}>
            {hydrated && progress.bestScore > 0 && (
              <span className={styles.bestPill}>
                <EmojiEventsIcon fontSize="small" />
                Best: <strong>{progress.bestScore}</strong>
              </span>
            )}
            {game.supportsMultiplayer && (
              <span className={styles.mpPill}>
                <GroupsRoundedIcon fontSize="small" />
                Multiplayer Ready
              </span>
            )}
            <button
              type="button"
              onClick={toggleSound}
              className={styles.soundBtn}
              aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
              title={muted ? "Unmute sound" : "Mute sound"}
            >
              {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
            </button>
          </div>
        </div>

        <section className={styles.heroCard}>
          <div className={styles.heroLeft}>
            <div className={styles.emojiBadge} aria-hidden="true">
              {game.emoji}
            </div>
            <div>
              <div className={styles.tagRow}>
                <span className={styles.mechanicTag}>{game.mechanicTag}</span>
                <span className={styles.metaChip}>{game.playersLabel}</span>
                <span className={styles.metaChip}>{game.difficulty}</span>
                <span className={styles.metaChip}>{game.estimatedMinutes}</span>
              </div>
              <h1 className={styles.title}>{game.title}</h1>
              <p className={styles.desc}>{game.description}</p>
            </div>
          </div>

          {started && (
            <button
              type="button"
              className={styles.introToggleBtn}
              onClick={() => setStarted(false)}
            >
              <ReplayRoundedIcon fontSize="small" />
              Rules
            </button>
          )}
        </section>

        <section className={styles.stageCard}>
          <AnimatePresence mode="wait">
            {!started ? (
              <motion.div
                key="intro"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
                className={styles.introScreen}
              >
                <div className={styles.introEmojiFloat} aria-hidden="true">
                  {game.emoji}
                </div>
                <h2 className={styles.introHeading}>Ready to Play {game.title}?</h2>
                <p className={styles.introTagline}>{game.tagline}</p>

                <div className={styles.instructionsBox}>
                  <h3>How to Play</h3>
                  <ol>
                    {game.instructions.map((step, idx) => (
                      <li key={idx}>
                        <span className={styles.stepNum}>{idx + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className={styles.introActions}>
                  <button
                    type="button"
                    onClick={handleStart}
                    className={styles.playBtn}
                  >
                    <PlayArrowRoundedIcon />
                    Play Now
                  </button>
                  {hydrated && progress.plays > 0 && (
                    <div className={styles.historyNote}>
                      Played {progress.plays} {progress.plays === 1 ? "time" : "times"}
                      {progress.completed ? " • Completed ✨" : ""}
                      {progress.bestScore > 0 ? ` • High Score: ${progress.bestScore}` : ""}
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="stage"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={styles.activeStage}
              >
                {children({
                  started,
                  onStart: handleStart,
                  onFinish: (score, options) => {
                    recordResult(score, { completed: options?.completed ?? true, customNote: options?.customNote });
                  },
                  onResetToIntro: () => setStarted(false),
                  bestScore: progress.bestScore,
                  plays: progress.plays,
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section className={styles.relatedSection}>
          <div className={styles.relatedHeader}>
            <h2>More in {category.emoji} {category.name}</h2>
            <Link href={`/games?category=${category.id}`} className={styles.viewMoreLink}>
              Browse category →
            </Link>
          </div>
          <div className={styles.relatedGrid}>
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/games/${item.slug}`}
                className={styles.relatedCard}
              >
                <span className={styles.relatedEmoji}>{item.emoji}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.mechanicTag}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
