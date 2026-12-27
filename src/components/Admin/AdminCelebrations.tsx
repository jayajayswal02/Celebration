"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
  getStatusTone,
} from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminCelebrations.module.css";

interface TemplateRow {
  id: string;
  name: string;
  slug: string;
  type: "WEBSITE" | "INVITATION" | "GIFT" | "EXPERIENCE";
  componentKey: string;
  description: string | null;
  previewImageUrl: string | null;
  supportedThemes: unknown;
  demoData: unknown;
  isActive: boolean;
  _count: { products: number; celebrations: number; customizationFields: number };
}

interface CelebrationRow {
  id: string;
  uniqueSlug: string;
  title: string;
  occasionType: string;
  themeKey: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "FLAGGED";
  viewCount: number;
  user: { name: string; email: string };
  product: { title: string };
  _count: { wishes: number; rsvps: number; media: number };
}

interface Props {
  templateType: "WEBSITE" | "INVITATION" | "GIFT";
  title: string;
  subtitle: string;
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminCelebrations({ templateType, title, subtitle, isFullAdmin, notify }: Props) {
  const [subTab, setSubTab] = useState<"templates" | "instances">("templates");
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [instances, setInstances] = useState<CelebrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TemplateRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "template" | "instance"; id: string; name: string } | null>(null);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    componentKey: "royal-wedding",
    description: "",
    previewImageUrl: "",
    themesJson: '[{"key":"royal-lavender","name":"Royal Lavender"}]',
    demoDataJson: "{}",
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);

      if (subTab === "templates") {
        qs.set("type", templateType);
        const res = await fetch(`/api/admin/templates?${qs.toString()}`);
        const json = (await res.json()) as { items?: TemplateRow[]; total?: number; totalPages?: number; error?: string };
        if (!res.ok) throw new Error(json.error ?? "Failed to load templates");
        setTemplates(json.items ?? []);
        setTotal(json.total ?? 0);
        setTotalPages(json.totalPages ?? 1);
      } else {
        const res = await fetch(`/api/admin/celebrations?${qs.toString()}`);
        const json = (await res.json()) as { items?: CelebrationRow[]; total?: number; totalPages?: number; error?: string };
        if (!res.ok) throw new Error(json.error ?? "Failed to load celebration instances");
        setInstances(json.items ?? []);
        setTotal(json.total ?? 0);
        setTotalPages(json.totalPages ?? 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, subTab, templateType]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      componentKey: templateType.toLowerCase(),
      description: "",
      previewImageUrl: "/images/products/wedding-website.svg",
      themesJson: '[{"key":"royal-lavender","name":"Royal Lavender"}]',
      demoDataJson: "{}",
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(t: TemplateRow) {
    setEditing(t);
    setForm({
      name: t.name,
      slug: t.slug,
      componentKey: t.componentKey,
      description: t.description ?? "",
      previewImageUrl: t.previewImageUrl ?? "",
      themesJson: JSON.stringify(t.supportedThemes ?? [], null, 2),
      demoDataJson: JSON.stringify(t.demoData ?? {}, null, 2),
      isActive: t.isActive,
    });
    setModalOpen(true);
  }

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const supportedThemes = JSON.parse(form.themesJson) as Record<string, unknown>[];
      const demoData = JSON.parse(form.demoDataJson) as Record<string, unknown>;
      const res = await fetch(
        editing ? `/api/admin/templates/${editing.id}` : "/api/admin/templates",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name.trim(),
            slug: (form.slug.trim() || slugify(form.name)).toLowerCase(),
            type: templateType,
            componentKey: form.componentKey.trim(),
            description: form.description.trim() || null,
            previewImageUrl: form.previewImageUrl.trim() || null,
            supportedThemes,
            demoData,
            isActive: form.isActive,
          }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to save template");
      notify(editing ? "Template updated!" : "Template created!");
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Invalid JSON or server error", "error");
    }
  }

  async function moderate(id: string, status: CelebrationRow["status"]) {
    const res = await fetch(`/api/admin/celebrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Celebration marked as ${status}`);
      await load();
    } else {
      notify("Moderation failed.", "error");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const url =
      deleteTarget.kind === "template"
        ? `/api/admin/templates/${deleteTarget.id}`
        : `/api/admin/celebrations/${deleteTarget.id}`;
    const res = await fetch(url, { method: "DELETE" });
    if (res.ok) {
      notify("Deleted successfully.");
      setDeleteTarget(null);
      await load();
    } else {
      notify("Could not delete record.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>{title}</h2>
          <p className={ui.panelSub}>{subtitle}</p>
        </div>
        {subTab === "templates" && (
          <button type="button" className={ui.btnPrimary} onClick={openCreate}>
            <AddRoundedIcon fontSize="small" />
            New Template
          </button>
        )}
      </div>

      <div className={ui.subTabs}>
        <button
          type="button"
          className={`${ui.subTab} ${subTab === "templates" ? ui.subTabActive : ""}`}
          onClick={() => { setSubTab("templates"); setPage(1); }}
        >
          Templates
        </button>
        <button
          type="button"
          className={`${ui.subTab} ${subTab === "instances" ? ui.subTabActive : ""}`}
          onClick={() => { setSubTab("instances"); setPage(1); }}
        >
          Published Celebrations
        </button>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder={subTab === "templates" ? "Search templates..." : "Search celebrations..."}
        filters={
          <select className={ui.selectControl} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {subTab === "templates" ? (
              <>
                <option value="active">Active</option>
                <option value="inactive">Disabled</option>
              </>
            ) : (
              <>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="FLAGGED">Flagged</option>
                <option value="ARCHIVED">Archived</option>
              </>
            )}
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : subTab === "templates" ? (
        templates.length === 0 ? (
          <EmptyState title="No templates found" description="Create reusable celebration templates with themes and sections." />
        ) : (
          <>
            <div className={styles.cardGrid}>
              {templates.map((t) => (
                <div key={t.id} className={styles.tplCard}>
                  <img
                    src={t.previewImageUrl ?? "/images/products/wedding-website.svg"}
                    alt={t.name}
                    className={styles.tplImg}
                  />
                  <div className={styles.tplBody}>
                    <div className={styles.tplTop}>
                      <span className={ui.cellPrimary}>{t.name}</span>
                      <StatusBadge label={t.isActive ? "Active" : "Off"} tone={t.isActive ? "success" : "neutral"} />
                    </div>
                    <span className={ui.cellMuted}>Key: {t.componentKey} · {t._count.celebrations} live sites</span>
                    <div className={ui.rowActions}>
                      <button type="button" className={ui.btnSmall} onClick={() => openEdit(t)}>Edit</button>
                      {isFullAdmin && (
                        <button
                          type="button"
                          className={`${ui.btnSmall} ${ui.btnSmallDanger}`}
                          onClick={() => setDeleteTarget({ kind: "template", id: t.id, name: t.name })}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
          </>
        )
      ) : instances.length === 0 ? (
        <EmptyState title="No celebration instances" description="Customer-created celebration sites will appear here for moderation." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Celebration</th>
                  <th>Owner</th>
                  <th>Occasion</th>
                  <th>Engagement</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {instances.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className={ui.cellPrimary}>{c.title}</span>
                      <span className={ui.cellMuted}>/celebrate/{c.uniqueSlug}</span>
                    </td>
                    <td>
                      <span className={ui.cellPrimary}>{c.user.name}</span>
                      <span className={ui.cellMuted}>{c.user.email}</span>
                    </td>
                    <td>{c.occasionType}</td>
                    <td>{c.viewCount} views · {c._count.wishes} wishes · {c._count.rsvps} RSVPs</td>
                    <td><StatusBadge label={c.status} tone={getStatusTone(c.status)} /></td>
                    <td>
                      <div className={ui.rowActions}>
                        <Link href={`/celebrate/${c.uniqueSlug}`} className={ui.btnSmall} target="_blank">Preview</Link>
                        <button type="button" className={ui.btnSmall} onClick={() => void moderate(c.id, "PUBLISHED")}>Approve</button>
                        <button type="button" className={ui.btnSmall} onClick={() => void moderate(c.id, "FLAGGED")}>Flag</button>
                        {isFullAdmin && (
                          <button
                            type="button"
                            className={`${ui.btnSmall} ${ui.btnSmallDanger}`}
                            onClick={() => setDeleteTarget({ kind: "instance", id: c.id, name: c.title })}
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

      <Modal open={modalOpen} title={editing ? "Edit Template" : `New ${templateType} Template`} onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={saveTemplate}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Template Name *</span>
              <input required className={ui.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: editing ? f.slug : slugify(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Slug *</span>
              <input required className={ui.input} value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Component Key *</span>
              <input required className={ui.input} value={form.componentKey} onChange={(e) => setForm((f) => ({ ...f, componentKey: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Preview Image URL</span>
              <input className={ui.input} value={form.previewImageUrl} onChange={(e) => setForm((f) => ({ ...f, previewImageUrl: e.target.value }))} />
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Description</span>
              <textarea className={ui.textarea} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Supported Themes (JSON Array)</span>
              <textarea className={ui.textarea} value={form.themesJson} onChange={(e) => setForm((f) => ({ ...f, themesJson: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Default Sections / Demo Data (JSON)</span>
              <textarea className={ui.textarea} value={form.demoDataJson} onChange={(e) => setForm((f) => ({ ...f, demoDataJson: e.target.value }))} />
            </label>
            <label className={ui.checkboxRow}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              <span>Template Active</span>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editing ? "Save Changes" : "Create Template"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm Deletion"
        description={`Delete "${deleteTarget?.name}" permanently?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
