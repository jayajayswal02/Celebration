"use client";

import { useCallback, useEffect, useState } from "react";
import type { GameProgress } from "./types";

const STORAGE_PREFIX = "ct_game_stats_v1:";

const DEFAULT_PROGRESS: GameProgress = {
  bestScore: 0,
  lastScore: 0,
  plays: 0,
  completed: false,
  updatedAt: "",
};

export function readGameProgress(slug: string): GameProgress {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + slug);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    return {
      bestScore: typeof parsed.bestScore === "number" ? parsed.bestScore : 0,
      lastScore: typeof parsed.lastScore === "number" ? parsed.lastScore : 0,
      plays: typeof parsed.plays === "number" ? parsed.plays : 0,
      completed: Boolean(parsed.completed),
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
      customNote: typeof parsed.customNote === "string" ? parsed.customNote : undefined,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveGameResult(
  slug: string,
  score: number,
  options?: { completed?: boolean; customNote?: string }
): GameProgress {
  const prev = readGameProgress(slug);
  const roundedScore = Math.max(0, Math.round(score));
  const next: GameProgress = {
    bestScore: Math.max(prev.bestScore, roundedScore),
    lastScore: roundedScore,
    plays: prev.plays + 1,
    completed: prev.completed || Boolean(options?.completed),
    updatedAt: new Date().toISOString(),
    customNote: options?.customNote ?? prev.customNote,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_PREFIX + slug, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent("ct-game-progress", { detail: { slug, progress: next } }));
    } catch {
      // Ignore storage quota errors safely
    }
  }
  return next;
}

export function readAllGameProgress(slugs: string[]): Record<string, GameProgress> {
  const result: Record<string, GameProgress> = {};
  for (const slug of slugs) {
    result[slug] = readGameProgress(slug);
  }
  return result;
}

export function useGameProgress(slug: string) {
  const [progress, setProgress] = useState<GameProgress>(DEFAULT_PROGRESS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProgress(readGameProgress(slug));
    setHydrated(true);

    function handleUpdate(event: Event) {
      const custom = event as CustomEvent<{ slug: string; progress: GameProgress }>;
      if (custom.detail?.slug === slug) {
        setProgress(custom.detail.progress);
      }
    }
    window.addEventListener("ct-game-progress", handleUpdate);
    return () => window.removeEventListener("ct-game-progress", handleUpdate);
  }, [slug]);

  const recordResult = useCallback(
    (score: number, options?: { completed?: boolean; customNote?: string }) => {
      const next = saveGameResult(slug, score, options);
      setProgress(next);
      return next;
    },
    [slug]
  );

  return { progress, hydrated, recordResult };
}
