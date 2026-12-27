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
} from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminCoupons.module.css";

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminCoupons({ isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<CouponRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CouponRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponRow | null>(null);

  const [form, setForm] = useState({
    code: "",
    description: "",
    discountType: "PERCENT" as "PERCENT" | "FIXED",
    discountValue: 15,
    minOrderAmount: 299,
    maxDiscount: "" as string | number,
    usageLimit: "" as string | number,
    expiresAt: "",
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`/api/admin/coupons?${qs}`);
      const json = (await res.json()) as { items?: CouponRow[]; total?: number; totalPages?: number; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load coupons");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load coupons.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({
      code: "",
      description: "",
      discountType: "PERCENT",
      discountValue: 20,
      minOrderAmount: 299,
      maxDiscount: 500,
      usageLimit: "",
      expiresAt: "",
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(c: CouponRow) {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description ?? "",
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderAmount: c.minOrderAmount,
      maxDiscount: c.maxDiscount ?? "",
      usageLimit: c.usageLimit ?? "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "",
      isActive: c.isActive,
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(editing ? `/api/admin/coupons/${editing.id}` : "/api/admin/coupons", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount),
        maxDiscount: form.maxDiscount === "" ? null : Number(form.maxDiscount),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        expiresAt: form.expiresAt || null,
        isActive: form.isActive,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify(editing ? "Coupon updated!" : "Coupon created!");
      setModalOpen(false);
      await load();
    } else {
      notify(json.error ?? "Failed to save coupon.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/coupons/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Coupon deleted.");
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
          <h2 className={ui.panelTitle}>Coupons &amp; Discounts</h2>
          <p className={ui.panelSub}>Manage promo codes, minimum spend rules, usage caps &amp; expiries.</p>
        </div>
        <button type="button" className={ui.btnPrimary} onClick={openCreate}>
          <AddRoundedIcon fontSize="small" />
          Create Coupon
        </button>
      </div>

      <Toolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} searchPlaceholder="Search coupon code..." />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No coupons created" description="Add festival and launch coupons to boost conversions." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min Spend</th>
                  <th>Usage</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className={styles.codeTag}>{c.code}</span>
                      {c.description && <span className={ui.cellMuted}>{c.description}</span>}
                    </td>
                    <td><strong>{c.discountType === "PERCENT" ? `${c.discountValue}% OFF` : `${formatPrice(c.discountValue)} OFF`}</strong></td>
                    <td>{formatPrice(c.minOrderAmount)}</td>
                    <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                    <td>{c.expiresAt ? formatDate(c.expiresAt) : "No expiry"}</td>
                    <td><StatusBadge label={c.isActive ? "Active" : "Paused"} tone={c.isActive ? "success" : "neutral"} /></td>
                    <td>
                      <div className={ui.rowActions}>
                        <button type="button" className={ui.btnSmall} onClick={() => openEdit(c)}>Edit</button>
                        {isFullAdmin && (
                          <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget(c)}>Delete</button>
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

      <Modal open={modalOpen} title={editing ? "Edit Coupon" : "Create Coupon"} onClose={() => setModalOpen(false)}>
        <form onSubmit={save}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Coupon Code *</span>
              <input required className={ui.input} value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Discount Type</span>
              <select className={ui.select} value={form.discountType} onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value as "PERCENT" | "FIXED" }))}>
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (INR)</option>
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Value *</span>
              <input type="number" required min={1} className={ui.input} value={form.discountValue} onChange={(e) => setForm((f) => ({ ...f, discountValue: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Min Order (INR)</span>
              <input type="number" min={0} className={ui.input} value={form.minOrderAmount} onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Max Discount (INR)</span>
              <input type="number" min={0} className={ui.input} value={form.maxDiscount} onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value === "" ? "" : Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Usage Limit</span>
              <input type="number" min={1} className={ui.input} value={form.usageLimit} onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value === "" ? "" : Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Expiry Date</span>
              <input type="date" className={ui.input} value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} />
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              <span>Coupon Active</span>
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Description</span>
              <input className={ui.input} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editing ? "Save Changes" : "Create Coupon"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Coupon?"
        description={`Remove coupon code ${deleteTarget?.code}?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
