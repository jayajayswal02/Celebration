"use client";

import React, { useCallback, useEffect, useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { formatDate, formatPrice, slugify } from "@/lib/format";
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Modal,
  Pagination,
  StatusBadge,
  Toolbar,
  getStatusTone,
} from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminGames.module.css";

const GAME_CATEGORIES = [
  "ROMANTIC",
  "COUPLE",
  "KIDS",
  "OFFICE",
  "COLLEGE",
  "PARTY",
  "CREATIVE",
  "BIRTHDAY",
  "WEDDING",
  "FESTIVAL",
] as const;

interface GameRow {
  id: string;
  slug: string;
  title: string;
  category: (typeof GAME_CATEGORIES)[number];
  description: string;
  price: number;
  discountPrice: number | null;
  isMultiplayer: boolean;
  maxPlayers: number;
  config: unknown;
  rewards: unknown;
  leaderboard: unknown;
  isFeatured: boolean;
  isActive: boolean;
  playCount: number;
  purchaseCount: number;
}

interface TournamentRow {
  id: string;
  title: string;
  category: string;
  entryFee: number;
  prizePool: string;
  maxTeams: number;
  registeredCount: number;
  status: string;
  startsAt: string | null;
}

interface ActiveRoomRow {
  code: string;
  gameSlug: string;
  phase: string;
  round: number;
  playerCount: number;
  updatedAt: string;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminGames({ isFullAdmin, notify }: Props) {
  const [tab, setTab] = useState<"games" | "tournaments" | "rooms">("games");
  const [games, setGames] = useState<GameRow[]>([]);
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [rooms, setRooms] = useState<ActiveRoomRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [gameModal, setGameModal] = useState(false);
  const [editingGame, setEditingGame] = useState<GameRow | null>(null);
  const [tourModal, setTourModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "game" | "tournament"; id: string; title: string } | null>(null);

  const [gForm, setGForm] = useState({
    title: "",
    slug: "",
    category: "ROMANTIC" as GameRow["category"],
    description: "",
    price: 0,
    discountPrice: "" as string | number,
    isMultiplayer: true,
    maxPlayers: 8,
    configJson: '{\n  "questions": []\n}',
    rewardsJson: "[]",
    leaderboardJson: "[]",
    isFeatured: false,
    isActive: true,
  });

  const [tForm, setTForm] = useState({
    title: "",
    category: "OFFICE" as GameRow["category"],
    entryFee: 199,
    prizePool: "₹10,000 + Trophy",
    maxTeams: 16,
    status: "UPCOMING",
    startsAt: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (catFilter) qs.set("category", catFilter);

      if (tab === "games" || tab === "rooms") {
        const res = await fetch(`/api/admin/games?${qs.toString()}`);
        const json = (await res.json()) as {
          items?: GameRow[];
          total?: number;
          totalPages?: number;
          activeRooms?: ActiveRoomRow[];
          error?: string;
        };
        if (!res.ok) throw new Error(json.error ?? "Failed to load games");
        setGames(json.items ?? []);
        setRooms(json.activeRooms ?? []);
        setTotal(json.total ?? 0);
        setTotalPages(json.totalPages ?? 1);
      } else {
        const res = await fetch(`/api/admin/tournaments?${qs.toString()}`);
        const json = (await res.json()) as {
          items?: TournamentRow[];
          total?: number;
          totalPages?: number;
          error?: string;
        };
        if (!res.ok) throw new Error(json.error ?? "Failed to load tournaments");
        setTournaments(json.items ?? []);
        setTotal(json.total ?? 0);
        setTotalPages(json.totalPages ?? 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load games.");
    } finally {
      setLoading(false);
    }
  }, [catFilter, page, search, tab]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreateGame() {
    setEditingGame(null);
    setGForm({
      title: "",
      slug: "",
      category: "PARTY",
      description: "",
      price: 0,
      discountPrice: "",
      isMultiplayer: true,
      maxPlayers: 8,
      configJson: '{\n  "questions": []\n}',
      rewardsJson: '[{"label":"Winner Crown","coins":500}]',
      leaderboardJson: "[]",
      isFeatured: false,
      isActive: true,
    });
    setGameModal(true);
  }

  function openEditGame(g: GameRow) {
    setEditingGame(g);
    setGForm({
      title: g.title,
      slug: g.slug,
      category: g.category,
      description: g.description,
      price: g.price,
      discountPrice: g.discountPrice ?? "",
      isMultiplayer: g.isMultiplayer,
      maxPlayers: g.maxPlayers,
      configJson: JSON.stringify(g.config ?? {}, null, 2),
      rewardsJson: JSON.stringify(g.rewards ?? [], null, 2),
      leaderboardJson: JSON.stringify(g.leaderboard ?? [], null, 2),
      isFeatured: g.isFeatured,
      isActive: g.isActive,
    });
    setGameModal(true);
  }

  async function saveGame(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(
        editingGame ? `/api/admin/games/${editingGame.id}` : "/api/admin/games",
        {
          method: editingGame ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: gForm.title.trim(),
            slug: (gForm.slug.trim() || slugify(gForm.title)).toLowerCase(),
            category: gForm.category,
            description: gForm.description.trim(),
            price: Number(gForm.price),
            discountPrice: gForm.discountPrice === "" ? null : Number(gForm.discountPrice),
            isMultiplayer: gForm.isMultiplayer,
            maxPlayers: Number(gForm.maxPlayers),
            config: JSON.parse(gForm.configJson),
            rewards: JSON.parse(gForm.rewardsJson),
            leaderboard: JSON.parse(gForm.leaderboardJson),
            isFeatured: gForm.isFeatured,
            isActive: gForm.isActive,
          }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to save game");
      notify(editingGame ? "Game updated!" : "Game added!");
      setGameModal(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Invalid JSON or error saving game.", "error");
    }
  }

  async function saveTournament(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/tournaments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...tForm,
        entryFee: Number(tForm.entryFee),
        maxTeams: Number(tForm.maxTeams),
        startsAt: tForm.startsAt || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify("Tournament scheduled!");
      setTourModal(false);
      await load();
    } else {
      notify(json.error ?? "Failed to create tournament.", "error");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const url =
      deleteTarget.kind === "game"
        ? `/api/admin/games/${deleteTarget.id}`
        : `/api/admin/tournaments/${deleteTarget.id}`;
    const res = await fetch(url, { method: "DELETE" });
    if (res.ok) {
      notify("Deleted successfully.");
      setDeleteTarget(null);
      await load();
    } else {
      notify("Delete failed.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Games &amp; Tournaments</h2>
          <p className={ui.panelSub}>Configure questions, answers, pricing, multiplayer, rewards, leaderboards &amp; live rooms.</p>
        </div>
        {tab === "games" && (
          <button type="button" className={ui.btnPrimary} onClick={openCreateGame}>
            <AddRoundedIcon fontSize="small" />
            Add Game
          </button>
        )}
        {tab === "tournaments" && (
          <button type="button" className={ui.btnPrimary} onClick={() => setTourModal(true)}>
            <AddRoundedIcon fontSize="small" />
            New Tournament
          </button>
        )}
      </div>

      <div className={ui.subTabs}>
        <button type="button" className={`${ui.subTab} ${tab === "games" ? ui.subTabActive : ""}`} onClick={() => { setTab("games"); setPage(1); }}>
          Game Catalog
        </button>
        <button type="button" className={`${ui.subTab} ${tab === "tournaments" ? ui.subTabActive : ""}`} onClick={() => { setTab("tournaments"); setPage(1); }}>
          Tournaments
        </button>
        <button type="button" className={`${ui.subTab} ${tab === "rooms" ? ui.subTabActive : ""}`} onClick={() => { setTab("rooms"); setPage(1); }}>
          Live Game Rooms ({rooms.length})
        </button>
      </div>

      {tab === "games" && (
        <Toolbar
          search={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search games..."
          filters={
            <select className={ui.selectControl} value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
              <option value="">All Categories</option>
              {GAME_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          }
        />
      )}

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : tab === "rooms" ? (
        rooms.length === 0 ? (
          <EmptyState title="No active multiplayer rooms" description="Rooms created by players in real time via SSE will appear here." />
        ) : (
          <div className={styles.roomGrid}>
            {rooms.map((r) => (
              <div key={r.code} className={styles.roomCard}>
                <strong className={styles.roomCode}>{r.code}</strong>
                <span className={ui.cellPrimary}>{r.gameSlug}</span>
                <span className={ui.cellMuted}>{r.playerCount} players · Round {r.round}</span>
                <StatusBadge label={r.phase} tone={getStatusTone(r.phase)} />
              </div>
            ))}
          </div>
        )
      ) : tab === "tournaments" ? (
        tournaments.length === 0 ? (
          <EmptyState title="No tournaments scheduled" description="Create office, college, or party tournaments with prizes." />
        ) : (
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Tournament</th>
                  <th>Category</th>
                  <th>Entry Fee</th>
                  <th>Prize Pool</th>
                  <th>Teams</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tournaments.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span className={ui.cellPrimary}>{t.title}</span>
                      <span className={ui.cellMuted}>{t.startsAt ? formatDate(t.startsAt) : "TBD"}</span>
                    </td>
                    <td>{t.category}</td>
                    <td>{t.entryFee === 0 ? "Free" : formatPrice(t.entryFee)}</td>
                    <td>{t.prizePool}</td>
                    <td>{t.registeredCount} / {t.maxTeams}</td>
                    <td><StatusBadge label={t.status} tone={getStatusTone(t.status)} /></td>
                    <td>
                      {isFullAdmin && (
                        <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget({ kind: "tournament", id: t.id, title: t.title })}>
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : games.length === 0 ? (
        <EmptyState title="No games found" description="Add Romantic, Couple, Kids, Office, College, or Party games." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Players</th>
                  <th>Activity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {games.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <span className={ui.cellPrimary}>{g.title}</span>
                      <span className={ui.cellMuted}>/{g.slug}</span>
                    </td>
                    <td><span className={styles.catChip}>{g.category}</span></td>
                    <td>{g.price === 0 ? "Free" : formatPrice(g.discountPrice ?? g.price)}</td>
                    <td>{g.isMultiplayer ? `Multiplayer (up to ${g.maxPlayers})` : "Single Player"}</td>
                    <td>{g.playCount} plays · {g.purchaseCount} purchases</td>
                    <td><StatusBadge label={g.isActive ? "Live" : "Hidden"} tone={g.isActive ? "success" : "neutral"} /></td>
                    <td>
                      <div className={ui.rowActions}>
                        <button type="button" className={ui.btnSmall} onClick={() => openEditGame(g)}>Configure</button>
                        {isFullAdmin && (
                          <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget({ kind: "game", id: g.id, title: g.title })}>Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      <Modal open={gameModal} title={editingGame ? "Configure Game" : "Add New Game"} onClose={() => setGameModal(false)} size="lg">
        <form onSubmit={saveGame}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Title *</span>
              <input required className={ui.input} value={gForm.title} onChange={(e) => setGForm((f) => ({ ...f, title: e.target.value, slug: editingGame ? f.slug : slugify(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Slug *</span>
              <input required className={ui.input} value={gForm.slug} onChange={(e) => setGForm((f) => ({ ...f, slug: slugify(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Category *</span>
              <select className={ui.select} value={gForm.category} onChange={(e) => setGForm((f) => ({ ...f, category: e.target.value as GameRow["category"] }))}>
                {GAME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Max Players</span>
              <input type="number" min={1} max={100} className={ui.input} value={gForm.maxPlayers} onChange={(e) => setGForm((f) => ({ ...f, maxPlayers: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Price (INR, 0 for Free)</span>
              <input type="number" min={0} className={ui.input} value={gForm.price} onChange={(e) => setGForm((f) => ({ ...f, price: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Discount Price (INR)</span>
              <input type="number" min={0} className={ui.input} value={gForm.discountPrice} onChange={(e) => setGForm((f) => ({ ...f, discountPrice: e.target.value === "" ? "" : Number(e.target.value) }))} />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Description *</span>
              <textarea required className={ui.textarea} value={gForm.description} onChange={(e) => setGForm((f) => ({ ...f, description: e.target.value }))} />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Questions / Answers &amp; Rules Config (JSON)</span>
              <textarea className={`${ui.textarea} ${styles.jsonArea}`} value={gForm.configJson} onChange={(e) => setGForm((f) => ({ ...f, configJson: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Rewards (JSON Array)</span>
              <textarea className={ui.textarea} value={gForm.rewardsJson} onChange={(e) => setGForm((f) => ({ ...f, rewardsJson: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Leaderboard (JSON Array)</span>
              <textarea className={ui.textarea} value={gForm.leaderboardJson} onChange={(e) => setGForm((f) => ({ ...f, leaderboardJson: e.target.value }))} />
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={gForm.isMultiplayer} onChange={(e) => setGForm((f) => ({ ...f, isMultiplayer: e.target.checked }))} />
              <span>Multiplayer Enabled</span>
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={gForm.isActive} onChange={(e) => setGForm((f) => ({ ...f, isActive: e.target.checked }))} />
              <span>Active &amp; Playable</span>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setGameModal(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editingGame ? "Save Game" : "Create Game"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={tourModal} title="Schedule Tournament" onClose={() => setTourModal(false)}>
        <form onSubmit={saveTournament}>
          <div className={ui.formGrid}>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Tournament Title *</span>
              <input required className={ui.input} value={tForm.title} onChange={(e) => setTForm((f) => ({ ...f, title: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Category</span>
              <select className={ui.select} value={tForm.category} onChange={(e) => setTForm((f) => ({ ...f, category: e.target.value as GameRow["category"] }))}>
                {GAME_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Entry Fee (INR)</span>
              <input type="number" min={0} className={ui.input} value={tForm.entryFee} onChange={(e) => setTForm((f) => ({ ...f, entryFee: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Prize Pool *</span>
              <input required className={ui.input} value={tForm.prizePool} onChange={(e) => setTForm((f) => ({ ...f, prizePool: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Max Teams</span>
              <input type="number" min={2} className={ui.input} value={tForm.maxTeams} onChange={(e) => setTForm((f) => ({ ...f, maxTeams: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Start Date</span>
              <input type="datetime-local" className={ui.input} value={tForm.startsAt} onChange={(e) => setTForm((f) => ({ ...f, startsAt: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Status</span>
              <select className={ui.select} value={tForm.status} onChange={(e) => setTForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="UPCOMING">Upcoming</option>
                <option value="LIVE">Live</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setTourModal(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>Create Tournament</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm Delete"
        description={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
