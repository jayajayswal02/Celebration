"use client";

import React, { useCallback, useEffect, useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { slugify } from "@/lib/format";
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
import styles from "./AdminCms.module.css";

const CMS_TYPES = [
  { key: "HERO", label: "Hero Sections" },
  { key: "BANNER", label: "Banners" },
  { key: "FEATURED_PRODUCT", label: "Featured Products" },
  { key: "FEATURED_GAME", label: "Featured Games" },
  { key: "OCCASION_HIGHLIGHT", label: "Occasion Categories" },
  { key: "TESTIMONIAL", label: "Testimonials" },
  { key: "FAQ", label: "FAQs" },
  { key: "BLOG", label: "Blogs" },
  { key: "FOOTER", label: "Footer Info" },
] as const;

interface CmsRow {
  id: string;
  type: (typeof CMS_TYPES)[number]["key"];
  title: string;
  slug: string | null;
  subtitle: string | null;
  content: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  displayOrder: number;
  isActive: boolean;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminCms({ isFullAdmin, notify }: Props) {
  const [activeType, setActiveType] = useState<CmsRow["type"]>("HERO");
  const [items, setItems] = useState<CmsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CmsRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CmsRow | null>(null);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    subtitle: "",
    content: "",
    imageUrl: "",
    ctaLabel: "",
    ctaUrl: "",
    displayOrder: 0,
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ type: activeType, page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`/api/admin/cms?${qs}`);
      const json = (await res.json()) as { items?: CmsRow[]; total?: number; totalPages?: number; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load content");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CMS content.");
    } finally {
      setLoading(false);
    }
  }, [activeType, page, search]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({
      title: "",
      slug: "",
      subtitle: "",
      content: "",
      imageUrl: "",
      ctaLabel: "",
      ctaUrl: "",
      displayOrder: 0,
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(item: CmsRow) {
    setEditing(item);
    setForm({
      title: item.title,
      slug: item.slug ?? "",
      subtitle: item.subtitle ?? "",
      content: item.content ?? "",
      imageUrl: item.imageUrl ?? "",
      ctaLabel: item.ctaLabel ?? "",
      ctaUrl: item.ctaUrl ?? "",
      displayOrder: item.displayOrder,
      isActive: item.isActive,
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(editing ? `/api/admin/cms/${editing.id}` : "/api/admin/cms", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: activeType,
        title: form.title.trim(),
        slug: form.slug.trim() || slugify(form.title),
        subtitle: form.subtitle.trim() || null,
        content: form.content.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        ctaLabel: form.ctaLabel.trim() || null,
        ctaUrl: form.ctaUrl.trim() || null,
        displayOrder: Number(form.displayOrder),
        isActive: form.isActive,
        metadata: {},
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify(editing ? "Content updated!" : "Content block added!");
      setModalOpen(false);
      await load();
    } else {
      notify(json.error ?? "Failed to save content.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/cms/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Content block deleted.");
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
          <h2 className={ui.panelTitle}>Website Content Management</h2>
          <p className={ui.panelSub}>Edit homepage banners, hero sections, testimonials, FAQs, blogs &amp; footer without code edits.</p>
        </div>
        <button type="button" className={ui.btnPrimary} onClick={openCreate}>
          <AddRoundedIcon fontSize="small" />
          Add Content Block
        </button>
      </div>

      <div className={ui.subTabs}>
        {CMS_TYPES.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`${ui.subTab} ${activeType === t.key ? ui.subTabActive : ""}`}
            onClick={() => { setActiveType(t.key); setPage(1); }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Toolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} searchPlaceholder="Search content title..." />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No content blocks in this section" description="Add your first item to manage this website section dynamically." />
      ) : (
        <>
          <div className={styles.grid}>
            {items.map((item) => (
              <div key={item.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={ui.cellPrimary}>{item.title}</span>
                  <StatusBadge label={item.isActive ? "Active" : "Draft"} tone={item.isActive ? "success" : "neutral"} />
                </div>
                {item.subtitle && <p className={ui.cellMuted}>{item.subtitle}</p>}
                {item.content && <p className={styles.excerpt}>{item.content}</p>}
                <div className={styles.cardFoot}>
                  <span className={ui.cellMuted}>Order: {item.displayOrder}</span>
                  <div className={ui.rowActions}>
                    <button type="button" className={ui.btnSmall} onClick={() => openEdit(item)}>Edit</button>
                    {isFullAdmin && (
                      <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget(item)}>Delete</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      <Modal open={modalOpen} title={editing ? "Edit Content Block" : `New ${activeType} Item`} onClose={() => setModalOpen(false)}>
        <form onSubmit={save}>
          <div className={ui.formGrid}>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Title / Question *</span>
              <input required className={ui.input} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Subtitle / Author / Eyebrow</span>
              <input className={ui.input} value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Body Content / Answer</span>
              <textarea className={ui.textarea} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Image URL</span>
              <input className={ui.input} value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Display Order</span>
              <input type="number" className={ui.input} value={form.displayOrder} onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>CTA Label</span>
              <input className={ui.input} value={form.ctaLabel} onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>CTA Link URL</span>
              <input className={ui.input} value={form.ctaUrl} onChange={(e) => setForm((f) => ({ ...f, ctaUrl: e.target.value }))} />
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              <span>Published / Active</span>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editing ? "Save Changes" : "Create Item"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Content Block?"
        description={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
