"use client";

import React, { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
  Toolbar,
} from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminReviews.module.css";

interface ReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isApproved: boolean;
  isVerifiedPurchase: boolean;
  createdAt: string;
  product: { id: string; title: string };
  user: { name: string; email: string };
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminReviews({ isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ReviewRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const res = await fetch(`/api/admin/reviews?${qs}`);
      const json = (await res.json()) as { items?: ReviewRow[]; total?: number; totalPages?: number; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load reviews");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  async function toggleApproval(r: ReviewRow) {
    const res = await fetch(`/api/admin/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isApproved: !r.isApproved }),
    });
    if (res.ok) {
      notify(r.isApproved ? "Review hidden." : "Review approved & product rating refreshed.");
      await load();
    } else {
      notify("Moderation failed.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/reviews/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Review deleted.");
      setDeleteTarget(null);
      await load();
    } else {
      notify("Could not delete review.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Reviews Moderation</h2>
          <p className={ui.panelSub}>Approve, hide, or remove customer reviews with automatic rating recalculation.</p>
        </div>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search review text, product, or author..."
        filters={
          <select className={ui.selectControl} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Reviews</option>
            <option value="approved">Approved</option>
            <option value="hidden">Hidden</option>
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No reviews found" description="Customer product reviews will appear here for moderation." />
      ) : (
        <>
          <div className={styles.list}>
            {items.map((r) => (
              <article key={r.id} className={styles.reviewCard}>
                <div className={styles.top}>
                  <div>
                    <strong className={ui.cellPrimary}>{r.product.title}</strong>
                    <span className={ui.cellMuted}>{r.user.name} ({r.user.email}) · {formatDate(r.createdAt)}</span>
                  </div>
                  <div className={ui.rowActions}>
                    <span className={styles.stars}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    <StatusBadge label={r.isApproved ? "Approved" : "Hidden"} tone={r.isApproved ? "success" : "neutral"} />
                  </div>
                </div>
                {r.title && <h3 className={styles.title}>{r.title}</h3>}
                <p className={styles.comment}>{r.comment}</p>
                <div className={ui.rowActions}>
                  <button type="button" className={ui.btnSmall} onClick={() => void toggleApproval(r)}>
                    {r.isApproved ? "Hide" : "Approve"}
                  </button>
                  {isFullAdmin && (
                    <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget(r)}>
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Review?"
        description="This permanently removes the review and recalculates the product rating."
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
