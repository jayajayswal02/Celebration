"use client";

import React, { useCallback, useEffect, useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import { formatPrice, slugify } from "@/lib/format";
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
import styles from "./AdminProducts.module.css";

interface ProductItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  discountPrice: number | null;
  categoryId: string;
  category: { id: string; name: string };
  templateId: string | null;
  badge: string | null;
  features: unknown;
  tags: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  isFeatured: boolean;
  isActive: boolean;
  salesCount: number;
  images: Array<{ url: string; isPrimary: boolean }>;
}

interface CategoryOption {
  id: string;
  name: string;
}

interface TemplateOption {
  id: string;
  name: string;
  type: string;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminProducts({ isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductItem | null>(null);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    shortDescription: "",
    description: "",
    price: 999,
    discountPrice: "" as string | number,
    categoryId: "",
    templateId: "",
    badge: "",
    imageUrl: "/images/products/wedding-website.svg",
    featuresText: "Instant Digital Delivery\nMobile Responsive\nCustom Share Link",
    tagsText: "featured",
    seoTitle: "",
    seoDescription: "",
    isFeatured: false,
    isActive: true,
  });

  const loadRefs = useCallback(async () => {
    const [cRes, tRes] = await Promise.all([
      fetch("/api/admin/categories?limit=100"),
      fetch("/api/admin/templates?limit=100"),
    ]);
    if (cRes.ok) {
      const cJson = (await cRes.json()) as { items?: CategoryOption[] };
      setCategories(cJson.items ?? []);
    }
    if (tRes.ok) {
      const tJson = (await tRes.json()) as { items?: TemplateOption[] };
      setTemplates(tJson.items ?? []);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "10",
        sortBy,
        sortOrder: sortBy === "title" ? "asc" : "desc",
      });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      if (catFilter) qs.set("category", catFilter);

      const res = await fetch(`/api/admin/products?${qs.toString()}`);
      const json = (await res.json()) as {
        items?: ProductItem[];
        total?: number;
        totalPages?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Failed to load products");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [catFilter, page, search, sortBy, statusFilter]);

  useEffect(() => {
    void loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({
      title: "",
      slug: "",
      shortDescription: "",
      description: "",
      price: 999,
      discountPrice: 749,
      categoryId: categories[0]?.id ?? "",
      templateId: "",
      badge: "",
      imageUrl: "/images/products/wedding-website.svg",
      featuresText: "Instant Digital Delivery\nMobile Responsive\nCustom Share Link",
      tagsText: "celebration",
      seoTitle: "",
      seoDescription: "",
      isFeatured: false,
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(item: ProductItem) {
    setEditing(item);
    const featList = Array.isArray(item.features)
      ? item.features.map((f) => String(f)).join("\n")
      : "";
    setForm({
      title: item.title,
      slug: item.slug,
      shortDescription: item.shortDescription,
      description: item.description,
      price: item.price,
      discountPrice: item.discountPrice ?? "",
      categoryId: item.categoryId,
      templateId: item.templateId ?? "",
      badge: item.badge ?? "",
      imageUrl: item.images[0]?.url ?? "/images/products/wedding-website.svg",
      featuresText: featList,
      tagsText: (item.tags ?? []).join(", "),
      seoTitle: item.seoTitle ?? "",
      seoDescription: item.seoDescription ?? "",
      isFeatured: item.isFeatured,
      isActive: item.isActive,
    });
    setModalOpen(true);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error ?? "Upload failed");
      setForm((prev) => ({ ...prev, imageUrl: json.url! }));
      notify("Image uploaded!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: (form.slug.trim() || slugify(form.title)).toLowerCase(),
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        discountPrice: form.discountPrice === "" ? null : Number(form.discountPrice),
        categoryId: form.categoryId,
        templateId: form.templateId || null,
        badge: form.badge.trim() || null,
        imageUrl: form.imageUrl.trim(),
        features: form.featuresText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        tags: form.tagsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        seoTitle: form.seoTitle.trim() || null,
        seoDescription: form.seoDescription.trim() || null,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
      };

      const res = await fetch(
        editing ? `/api/admin/products/${editing.id}` : "/api/admin/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to save product");
      notify(editing ? "Product updated!" : "Product created!");
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save product", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleField(item: ProductItem, field: "isActive" | "isFeatured") {
    const res = await fetch(`/api/admin/products/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !item[field] }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, [field]: !p[field] } : p))
      );
      notify("Product status updated.");
    } else {
      notify("Failed to update product.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/products/${deleteTarget.id}?hard=true`, {
      method: "DELETE",
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) {
      notify("Product deleted.");
      setDeleteTarget(null);
      await load();
    } else {
      notify(json.error ?? "Could not delete product.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Products Catalog</h2>
          <p className={ui.panelSub}>Create, upload images, price, optimize SEO, and publish products.</p>
        </div>
        <button type="button" className={ui.btnPrimary} onClick={openCreate}>
          <AddRoundedIcon fontSize="small" />
          Add Product
        </button>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search products or slugs..."
        filters={
          <>
            <select
              className={ui.selectControl}
              value={catFilter}
              onChange={(e) => {
                setCatFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              className={ui.selectControl}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="active">Published</option>
              <option value="inactive">Draft / Hidden</option>
              <option value="featured">Featured</option>
            </select>
            <select
              className={ui.selectControl}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="createdAt">Newest</option>
              <option value="salesCount">Best Selling</option>
              <option value="price">Price</option>
              <option value="title">Title</option>
            </select>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState label="Loading products..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Try adjusting your filters or create your first marketplace product."
          action={
            <button type="button" className={ui.btnPrimary} onClick={openCreate}>
              Create Product
            </button>
          }
        />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Sales</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className={styles.prodCell}>
                        <img
                          src={p.images[0]?.url ?? "/images/products/wedding-website.svg"}
                          alt={p.title}
                          className={styles.thumb}
                        />
                        <div>
                          <span className={ui.cellPrimary}>{p.title}</span>
                          <span className={ui.cellMuted}>/{p.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td>{p.category.name}</td>
                    <td>
                      <strong>{formatPrice(p.discountPrice ?? p.price)}</strong>
                      {p.discountPrice !== null && p.discountPrice < p.price && (
                        <span className={ui.cellMuted}>MRP {formatPrice(p.price)}</span>
                      )}
                    </td>
                    <td>{p.salesCount}</td>
                    <td>
                      <div className={ui.rowActions}>
                        <StatusBadge label={p.isActive ? "Live" : "Hidden"} tone={p.isActive ? "success" : "neutral"} />
                        {p.isFeatured && <StatusBadge label="Featured" tone="gold" />}
                      </div>
                    </td>
                    <td>
                      <div className={ui.rowActions}>
                        <button type="button" className={ui.btnSmall} onClick={() => openEdit(p)}>Edit</button>
                        <button type="button" className={ui.btnSmall} onClick={() => void toggleField(p, "isFeatured")}>
                          {p.isFeatured ? "Unfeature" : "Feature"}
                        </button>
                        <button type="button" className={ui.btnSmall} onClick={() => void toggleField(p, "isActive")}>
                          {p.isActive ? "Hide" : "Publish"}
                        </button>
                        {isFullAdmin && (
                          <button
                            type="button"
                            className={`${ui.btnSmall} ${ui.btnSmallDanger}`}
                            onClick={() => setDeleteTarget(p)}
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

      <Modal
        open={modalOpen}
        title={editing ? "Edit Product" : "Create New Product"}
        subtitle="Configure pricing, preview media, template mapping, and SEO metadata."
        onClose={() => setModalOpen(false)}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Product Title *</span>
              <input
                required
                className={ui.input}
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    title: e.target.value,
                    slug: editing ? f.slug : slugify(e.target.value),
                  }))
                }
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>URL Slug *</span>
              <input
                required
                className={ui.input}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Category *</span>
              <select
                required
                className={ui.select}
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Template Link (optional)</span>
              <select
                className={ui.select}
                value={form.templateId}
                onChange={(e) => setForm((f) => ({ ...f, templateId: e.target.value }))}
              >
                <option value="">None</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.type})</option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Regular Price (INR) *</span>
              <input
                type="number"
                required
                min={0}
                className={ui.input}
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Discount Price (INR)</span>
              <input
                type="number"
                min={0}
                className={ui.input}
                value={form.discountPrice}
                onChange={(e) =>
                  setForm((f) => ({ ...f, discountPrice: e.target.value === "" ? "" : Number(e.target.value) }))
                }
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Primary Image URL *</span>
              <input
                required
                className={ui.input}
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              />
            </label>
            <div className={ui.field}>
              <span className={ui.label}>Upload Image</span>
              <label className={styles.uploadBtn}>
                <CloudUploadRoundedIcon fontSize="small" />
                <span>{uploading ? "Uploading..." : "Choose File"}</span>
                <input type="file" accept="image/*" onChange={handleUpload} className={styles.fileInput} />
              </label>
            </div>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Short Description *</span>
              <input
                required
                className={ui.input}
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Full Description *</span>
              <textarea
                required
                className={ui.textarea}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Features (one per line) *</span>
              <textarea
                required
                className={ui.textarea}
                value={form.featuresText}
                onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Tags (comma-separated) &amp; Badge</span>
              <input
                className={ui.input}
                placeholder="wedding, featured, romantic"
                value={form.tagsText}
                onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
              />
              <input
                className={ui.input}
                placeholder="Optional badge (e.g. Best Seller)"
                value={form.badge}
                onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>SEO Title</span>
              <input
                className={ui.input}
                value={form.seoTitle}
                onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>SEO Description</span>
              <input
                className={ui.input}
                value={form.seoDescription}
                onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
              />
            </label>
            <label className={ui.checkboxRow}>
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
              />
              <span>Featured on Homepage</span>
            </label>
            <label className={ui.checkboxRow}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              <span>Published &amp; Visible</span>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className={ui.btnPrimary} disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? Products referenced by past orders should be hidden instead.`}
        confirmLabel="Delete Product"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
