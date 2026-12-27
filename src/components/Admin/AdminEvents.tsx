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
import styles from "./AdminEvents.module.css";

interface EventRow {
  id: string;
  type: "CORPORATE" | "COLLEGE";
  organization: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  eventTitle: string;
  packageName: string | null;
  guestCount: number;
  budget: number;
  eventDate: string | null;
  status: "NEW" | "CONTACTED" | "PROPOSAL_SENT" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  notes: string | null;
}

interface Props {
  eventType: "CORPORATE" | "COLLEGE";
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminEvents({ eventType, isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventRow | null>(null);

  const [form, setForm] = useState({
    organization: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    eventTitle: "",
    packageName: "",
    guestCount: 100,
    budget: 25000,
    eventDate: "",
    status: "NEW" as EventRow["status"],
    notes: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ type: eventType, page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const res = await fetch(`/api/admin/events?${qs}`);
      const json = (await res.json()) as { items?: EventRow[]; total?: number; totalPages?: number; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load events");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event inquiries.");
    } finally {
      setLoading(false);
    }
  }, [eventType, page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({
      organization: "",
      contactName: "",
      contactEmail: "",
      contactPhone: "",
      eventTitle: "",
      packageName: eventType === "CORPORATE" ? "Office Game Show Pro" : "Campus Fest Pack",
      guestCount: 100,
      budget: 25000,
      eventDate: "",
      status: "NEW",
      notes: "",
    });
    setModalOpen(true);
  }

  function openEdit(ev: EventRow) {
    setEditing(ev);
    setForm({
      organization: ev.organization,
      contactName: ev.contactName,
      contactEmail: ev.contactEmail,
      contactPhone: ev.contactPhone ?? "",
      eventTitle: ev.eventTitle,
      packageName: ev.packageName ?? "",
      guestCount: ev.guestCount,
      budget: ev.budget,
      eventDate: ev.eventDate ? ev.eventDate.slice(0, 10) : "",
      status: ev.status,
      notes: ev.notes ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(editing ? `/api/admin/events/${editing.id}` : "/api/admin/events", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: eventType,
        ...form,
        guestCount: Number(form.guestCount),
        budget: Number(form.budget),
        eventDate: form.eventDate || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify(editing ? "Event updated!" : "Event inquiry created!");
      setModalOpen(false);
      await load();
    } else {
      notify(json.error ?? "Failed to save event.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/events/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Event removed.");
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
          <h2 className={ui.panelTitle}>
            {eventType === "CORPORATE" ? "Corporate Events" : "College Events"}
          </h2>
          <p className={ui.panelSub}>
            Manage custom bookings, team packages, budgets, and event pipeline status.
          </p>
        </div>
        <button type="button" className={ui.btnPrimary} onClick={openCreate}>
          <AddRoundedIcon fontSize="small" />
          New {eventType === "CORPORATE" ? "Corporate" : "College"} Event
        </button>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search organization or event..."
        filters={
          <select className={ui.selectControl} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Stages</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="PROPOSAL_SENT">Proposal Sent</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${eventType.toLowerCase()} events yet`}
          description="Add incoming bookings and track them from inquiry to completion."
        />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Contact</th>
                  <th>Scale</th>
                  <th>Budget</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <span className={ui.cellPrimary}>{ev.eventTitle}</span>
                      <span className={ui.cellMuted}>{ev.organization}</span>
                    </td>
                    <td>
                      <span className={ui.cellPrimary}>{ev.contactName}</span>
                      <span className={ui.cellMuted}>{ev.contactEmail}</span>
                    </td>
                    <td><span className={styles.scalePill}>{ev.guestCount} guests</span></td>
                    <td><strong>{formatPrice(ev.budget)}</strong></td>
                    <td>{ev.eventDate ? formatDate(ev.eventDate) : "TBD"}</td>
                    <td><StatusBadge label={ev.status.replace("_", " ")} tone={getStatusTone(ev.status)} /></td>
                    <td>
                      <div className={ui.rowActions}>
                        <button type="button" className={ui.btnSmall} onClick={() => openEdit(ev)}>Edit</button>
                        {isFullAdmin && (
                          <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => setDeleteTarget(ev)}>Delete</button>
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

      <Modal open={modalOpen} title={editing ? "Edit Event Inquiry" : "New Event Inquiry"} onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={save}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Event Title *</span>
              <input required className={ui.input} value={form.eventTitle} onChange={(e) => setForm((f) => ({ ...f, eventTitle: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Organization / Campus *</span>
              <input required className={ui.input} value={form.organization} onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Contact Name *</span>
              <input required className={ui.input} value={form.contactName} onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Contact Email *</span>
              <input type="email" required className={ui.input} value={form.contactEmail} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Phone</span>
              <input className={ui.input} value={form.contactPhone} onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Package</span>
              <input className={ui.input} value={form.packageName} onChange={(e) => setForm((f) => ({ ...f, packageName: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Guest Count</span>
              <input type="number" min={1} className={ui.input} value={form.guestCount} onChange={(e) => setForm((f) => ({ ...f, guestCount: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Budget (INR)</span>
              <input type="number" min={0} className={ui.input} value={form.budget} onChange={(e) => setForm((f) => ({ ...f, budget: Number(e.target.value) }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Event Date</span>
              <input type="date" className={ui.input} value={form.eventDate} onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Pipeline Stage</span>
              <select className={ui.select} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EventRow["status"] }))}>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="PROPOSAL_SENT">Proposal Sent</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>
            <label className={`${ui.field} ${ui.formFull}`}>
              <span className={ui.label}>Notes</span>
              <textarea className={ui.textarea} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>{editing ? "Save Changes" : "Create Inquiry"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event?"
        description={`Delete "${deleteTarget?.eventTitle}"?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
