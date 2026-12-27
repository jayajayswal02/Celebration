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
import styles from "./AdminCategories.module.css";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  shortTagline: string | null;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isOccasion: boolean;
  isActive: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  _count: { products: number };
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminCategories({ isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    shortTagline: "",
    description: "",
    imageUrl: "",
    displayOrder: 0,
    isOccasion: false,
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "15" });
      if (search.trim()) qs.set("search", search.trim());
      if (typeFilter) qs.set("type", typeFilter);
      const res = await fetch(`/api/admin/categories?${qs.toString()}`);
      const json = (await res.json()) as {
        items?: CategoryRow[];
        total?: number;
        totalPages?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Failed to load categories");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }, [page, search, typeFilter]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      shortTagline: "",
      description: "",
      imageUrl: "",
      displayOrder: 0,
      isOccasion: false,
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(c: CategoryRow) {
    setEditing(c);
    setForm({
      name: c.name,
      slug: c.slug,
      shortTagline: c.shortTagline ?? "",
      description: c.description ?? "",
      imageUrl: c.imageUrl ?? "",
      displayOrder: c.displayOrder,
      isOccasion: c.isOccasion,
      isActive: c.isActive,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(
      editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          slug: (form.slug.trim() || slugify(form.name)).toLowerCase(),
          shortTagline: form.shortTagline.trim() || null,
          description: form.description.trim() || null,
          imageUrl: form.imageUrl.trim() || null,
          displayOrder: Number(form.displayOrder),
          isOccasion: form.isOccasion,
          isActive: form.isActive,
        }),
      }
    );
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify(editing ? "Category updated!" : "Category created!");
      setModalOpen(false);
      await load();
    } else {
      notify(json.error ?? "Failed to save category.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) {
      notify("Category deleted.");
      setDeleteTarget(null);
      await load();
    } else {
      notify(json.error ?? "Unable to delete category.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Categories &amp; Occasions</h2>
          <p className={ui.panelSub}>Organize marketplace product categories and occasion hubs.</p>
        </div>
        <button type="button" className={ui.btnPrimary} onClick={openCreate}>
          <AddRoundedIcon fontSize="small" />
          Add Category
        </button>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search categories..."
        filters={
          <select
            className={ui.selectControl}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="occasion">Occasion Hubs</option>
            <option value="marketplace">Marketplace Categories</option>
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No categories found" description="Create categories to organize products and occasions." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Products</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className={ui.cellPrimary}>{c.name}</span>
                      <span className={ui.cellMuted}>/{c.slug}</span>
                    </td>
                    <td><span className={styles.typeTag}>{c.isOccasion ? "Occasion" : "Marketplace"}</span></td>
                    <td>{c._count.products}</td>
                    <td>{c.displayOrder}</td>
                    <td><StatusBadge label={c.isActive ? "Active" : "Hidden"} tone={c.isActive ? "success" : "neutral"} /></td>
                    <td>
                      <div className={ui.rowActions}>
                        <button type="button" className={ui.btnSmall} onClick={() => openEdit(c)}>Edit</button>
                        {isFullAdmin && (
                          <button
                            type="button"
                            className={`${ui.btnSmall} ${ui.btnSmallDanger}`}
                            onClick={() => setDeleteTarget(c)}
                          >
                            Delete
                          </button>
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

      <Modal open={modalOpen} title={editing ? "Edit Category" : "New Category"} onClose={() => setModalOpen(false)} size="md">
        <form onSubmit={handleSubmit}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Name *</span>
              <input
                required
                className={ui.input}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: editing ? f.slug : slugify(e.target.value) }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Slug *</span>
              <input
                required
                className={ui.input}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
              />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Short Tagline</span>
              <input className={ui.input} value={form.shortTagline} onChange={(e) => setForm((f) => ({ ...f, shortTagline: e.target.value }))} />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Description</span>
              <textarea className={ui.textarea} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Image URL</span>
              <input className={ui.input} value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Display Order</span>
              <input type="number" className={ui.input} value={form.displayOrder} onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) }))} />
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={form.isOccasion} onChange={(e) => setForm((f) => ({ ...f, isOccasion: e.target.checked }))} />
              <span>Occasion Hub</span>
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              <span>Active</span>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editing ? "Save Changes" : "Create Category"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        description={`Delete "${deleteTarget?.name}"? Categories with linked products must be reassigned first.`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
