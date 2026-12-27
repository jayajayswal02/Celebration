"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SearchIcon from "@mui/icons-material/Search";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import CasinoRoundedIcon from "@mui/icons-material/CasinoRounded";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import { GAME_CATEGORIES, GAMES_CATALOG, searchGames } from "@/lib/games/catalog";
import { readAllGameProgress } from "@/lib/games/storage";
import type { GameCategoryId, GameProgress } from "@/lib/games/types";
import styles from "./GamesHub.module.css";

interface GamesHubProps {
  initialCategory?: string;
}

export function GamesHub({ initialCategory }: GamesHubProps) {
  const router = useRouter();
  const validInitial = GAME_CATEGORIES.some((c) => c.id === initialCategory)
    ? (initialCategory as GameCategoryId)
    : "all";
  const [category, setCategory] = useState<GameCategoryId | "all">(validInitial);
  const [query, setQuery] = useState("");
  const [mpOnly, setMpOnly] = useState(false);
  const [progressMap, setProgressMap] = useState<Record<string, GameProgress>>({});

  useEffect(() => {
    setProgressMap(readAllGameProgress(GAMES_CATALOG.map((g) => g.slug)));
  }, []);

  const filtered = useMemo(() => {
    let list = query.trim() ? searchGames(query) : GAMES_CATALOG;
    if (category !== "all") list = list.filter((g) => g.categoryId === category);
    if (mpOnly) list = list.filter((g) => g.supportsMultiplayer);
    return list;
  }, [category, mpOnly, query]);

  const visibleCategories = useMemo(
    () => GAME_CATEGORIES.filter((c) => filtered.some((g) => g.categoryId === c.id)),
    [filtered]
  );

  const completedCount = Object.values(progressMap).filter((p) => p.completed).length;
  const totalPlays = Object.values(progressMap).reduce((sum, p) => sum + p.plays, 0);

  return (
    <div className={styles.page}>
      <div className={`ct-container ${styles.inner}`}>
        <section className={styles.hero}>
          <span className={styles.kicker}>✨ Interactive Experiences Hub</span>
          <h1 className={styles.title}>46 Unique Games for Every Celebration</h1>
          <p className={styles.subtitle}>
            Play romantic ciphers, scratch-off love cards, real-time party deduction rooms, kids arcade runners, drag-and-drop cake bakeries, Holi color cannons &amp; more — right in your browser.
          </p>

          <div className={styles.statsRow}>
            <div className={styles.statChip}>
              <strong>8</strong>
              <span>Categories</span>
            </div>
            <div className={styles.statChip}>
              <strong>46</strong>
              <span>Unique Games</span>
            </div>
            <div className={styles.statChip}>
              <strong>{completedCount}</strong>
              <span>Completed</span>
            </div>
            <div className={styles.statChip}>
              <strong>{totalPlays}</strong>
              <span>Total Plays</span>
            </div>
          </div>
        </section>

        <section className={styles.controls}>
          <div className={styles.searchWrap}>
            <SearchIcon className={styles.searchIcon} fontSize="small" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games by title, mechanic, or mood..."
              className={styles.searchInput}
            />
          </div>

          <div className={styles.controlActions}>
            <button
              type="button"
              onClick={() => setMpOnly((m) => !m)}
              className={`${styles.filterToggle} ${mpOnly ? styles.filterToggleActive : ""}`}
            >
              <GroupsRoundedIcon fontSize="small" />
              Multiplayer Ready
            </button>
            <button
              type="button"
              onClick={() => {
                const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
                if (pick) router.push(`/games/${pick.slug}`);
              }}
              className={styles.surpriseBtn}
            >
              <CasinoRoundedIcon fontSize="small" />
              Surprise Me
            </button>
          </div>
        </section>

        <div className={styles.catTabs}>
          <button
            type="button"
            className={`${styles.catTab} ${category === "all" ? styles.catTabActive : ""}`}
            onClick={() => setCategory("all")}
          >
            ✨ All ({GAMES_CATALOG.length})
          </button>
          {GAME_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            const count = GAMES_CATALOG.filter((g) => g.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                className={`${styles.catTab} ${active ? styles.catTabActive : ""}`}
                style={active ? { background: cat.accent, borderColor: cat.accent, color: "#fff" } : undefined}
                onClick={() => setCategory(active ? "all" : cat.id)}
              >
                <span>{cat.emoji}</span>
                <span>{cat.shortName}</span>
                <span className={styles.tabCount}>{count}</span>
              </button>
            );
          })}
        </div>

        {visibleCategories.length === 0 ? (
          <div className={styles.empty}>
            <span>🔍</span>
            <h3>No games matched your filter</h3>
            <button
              type="button"
              className={styles.surpriseBtn}
              onClick={() => {
                setQuery("");
                setCategory("all");
                setMpOnly(false);
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className={styles.sections}>
            {visibleCategories.map((cat) => {
              const catGames = filtered.filter((g) => g.categoryId === cat.id);
              return (
                <section
                  key={cat.id}
                  className={styles.section}
                  style={
                    {
                      "--cat-accent": cat.accent,
                      "--cat-soft": cat.softBg,
                      "--cat-border": cat.borderColor,
                    } as React.CSSProperties
                  }
                >
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionTitleWrap}>
                      <span className={styles.sectionEmoji}>{cat.emoji}</span>
                      <div>
                        <h2>{cat.name}</h2>
                        <p>{cat.tagline}</p>
                      </div>
                    </div>
                    <span className={styles.sectionCount}>{catGames.length} games</span>
                  </div>

                  <div className={styles.grid}>
                    {catGames.map((game) => {
                      const stats = progressMap[game.slug];
                      return (
                        <Link key={game.slug} href={`/games/${game.slug}`} className={styles.card}>
                          <div className={styles.cardTop}>
                            <span className={styles.cardEmoji}>{game.emoji}</span>
                            <div className={styles.badges}>
                              {game.supportsMultiplayer && (
                                <span className={styles.mpBadge}>
                                  <GroupsRoundedIcon sx={{ fontSize: 13 }} /> Live Room
                                </span>
                              )}
                              {stats && stats.bestScore > 0 && (
                                <span className={styles.scoreBadge}>
                                  <EmojiEventsIcon sx={{ fontSize: 13 }} /> {stats.bestScore}
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className={styles.cardTitle}>{game.title}</h3>
                          <p className={styles.cardTagline}>{game.tagline}</p>

                          <div className={styles.cardFooter}>
                            <span className={styles.mechTag}>{game.mechanicTag}</span>
                            <span className={styles.playCue}>
                              Play <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
