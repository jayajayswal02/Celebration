"use client";

import React, { useCallback, useEffect, useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { formatDate, formatPrice } from "@/lib/format";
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
import styles from "./AdminGiftCards.module.css";

interface GiftCardRow {
  id: string;
  code: string;
  initialBalance: number;
  currentBalance: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string | null;
  themeKey: string;
  status: "ACTIVE" | "REDEEMED" | "EXPIRED" | "DISABLED";
  expiresAt: string | null;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminGiftCards({ isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<GiftCardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GiftCardRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GiftCardRow | null>(null);
  const [form, setForm] = useState({
    code: "",
    initialBalance: 1000,
    currentBalance: 1000,
    recipientName: "",
    recipientEmail: "",
    senderName: "Celebration Treasure",
    message: "",
    status: "ACTIVE" as GiftCardRow["status"],
    expiresAt: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const res = await fetch(`/api/admin/gift-cards?${qs.toString()}`);
      const json = (await res.json()) as { items?: GiftCardRow[]; total?: number; totalPages?: number; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load gift cards");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load gift cards.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    setForm({
      code: `CT-GIFT-${rand}`,
      initialBalance: 1000,
      currentBalance: 1000,
      recipientName: "",
      recipientEmail: "",
      senderName: "Celebration Treasure",
      message: "",
      status: "ACTIVE",
      expiresAt: "",
    });
    setModalOpen(true);
  }

  function openEdit(g: GiftCardRow) {
    setEditing(g);
    setForm({
      code: g.code,
      initialBalance: g.initialBalance,
      currentBalance: g.currentBalance,
      recipientName: g.recipientName,
      recipientEmail: g.recipientEmail,
      senderName: g.senderName ?? "",
      message: "",
      status: g.status,
      expiresAt: g.expiresAt ? g.expiresAt.slice(0, 10) : "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(
      editing ? `/api/admin/gift-cards/${editing.id}` : "/api/admin/gift-cards",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          initialBalance: Number(form.initialBalance),
          currentBalance: Number(form.currentBalance),
          expiresAt: form.expiresAt || null,
        }),
      }
    );
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify(editing ? "Gift card updated!" : "Gift card issued!");
      setModalOpen(false);
      await load();
    } else {
      notify(json.error ?? "Failed to save gift card.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/gift-cards/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Gift card deleted.");
      setDeleteTarget(null);
      await load();
    } else {
      notify("Could not delete gift card.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Digital Gift Cards</h2>
          <p className={ui.panelSub}>Issue redeemable gift cards, adjust balances, and track expiry.</p>
        </div>
        <button type="button" className={ui.btnPrimary} onClick={openCreate}>
          <AddRoundedIcon fontSize="small" />
          Issue Gift Card
        </button>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search code or recipient..."
        filters={
          <select className={ui.selectControl} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="REDEEMED">Redeemed</option>
            <option value="EXPIRED">Expired</option>
            <option value="DISABLED">Disabled</option>
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No gift cards issued yet" description="Issue digital gift cards for birthdays, weddings, and corporate gifting." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Recipient</th>
                  <th>Balance</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((g) => (
                  <tr key={g.id}>
                    <td><span className={styles.codePill}>{g.code}</span></td>
                    <td>
                      <span className={ui.cellPrimary}>{g.recipientName}</span>
                      <span className={ui.cellMuted}>{g.recipientEmail}</span>
                    </td>
                    <td>
                      <strong>{formatPrice(g.currentBalance)}</strong>
                      <span className={ui.cellMuted}>of {formatPrice(g.initialBalance)}</span>
                    </td>
                    <td>{g.expiresAt ? formatDate(g.expiresAt) : "Never"}</td>
                    <td><StatusBadge label={g.status} tone={getStatusTone(g.status)} /></td>
                    <td>
                      <div className={ui.rowActions}>
                        <button type="button" className={ui.btnSmall} onClick={() => openEdit(g)}>Edit</button>
                        {isFullAdmin && (
                          <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget(g)}>Delete</button>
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

      <Modal open={modalOpen} title={editing ? "Edit Gift Card" : "Issue New Gift Card"} onClose={() => setModalOpen(false)}>
        <form onSubmit={save}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Gift Card Code *</span>
              <input required className={ui.input} value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Status</span>
              <select className={ui.select} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as GiftCardRow["status"] }))}>
                <option value="ACTIVE">Active</option>
                <option value="REDEEMED">Redeemed</option>
                <option value="EXPIRED">Expired</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Initial Balance (INR) *</span>
              <input type="number" required min={50} className={ui.input} value={form.initialBalance} onChange={(e) => setForm((f) => ({ ...f, initialBalance: Number(e.target.value), currentBalance: editing ? f.currentBalance : Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Current Balance (INR) *</span>
              <input type="number" required min={0} className={ui.input} value={form.currentBalance} onChange={(e) => setForm((f) => ({ ...f, currentBalance: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Recipient Name *</span>
              <input required className={ui.input} value={form.recipientName} onChange={(e) => setForm((f) => ({ ...f, recipientName: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Recipient Email *</span>
              <input type="email" required className={ui.input} value={form.recipientEmail} onChange={(e) => setForm((f) => ({ ...f, recipientEmail: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Sender Name</span>
              <input className={ui.input} value={form.senderName} onChange={(e) => setForm((f) => ({ ...f, senderName: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Expiry Date</span>
              <input type="date" className={ui.input} value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} />
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editing ? "Save Changes" : "Issue Card"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Gift Card?"
        description={`Remove gift card ${deleteTarget?.code}?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
