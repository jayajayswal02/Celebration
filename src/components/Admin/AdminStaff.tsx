"use client";

import React, { useCallback, useEffect, useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { formatDate } from "@/lib/format";
import { EmptyState, ErrorBanner, LoadingState, Modal, StatusBadge, getStatusTone } from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminStaff.module.css";

interface StaffRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  role: { name: "ADMIN" | "MODERATOR" | "CUSTOMER" };
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminStaff({ isFullAdmin, notify }: Props) {
  const [tab, setTab] = useState<"staff" | "audit">("staff");
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "MODERATOR" as "ADMIN" | "MODERATOR",
  });

  const load = useCallback(async () => {
    if (!isFullAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(tab === "staff" ? "/api/admin/staff" : "/api/admin/audit-logs?limit=30");
      const json = (await res.json()) as { items?: StaffRow[] | AuditRow[]; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load");
      if (tab === "staff") setStaff((json.items as StaffRow[]) ?? []);
      else setAudits((json.items as AuditRow[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load staff records.");
    } finally {
      setLoading(false);
    }
  }, [isFullAdmin, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!isFullAdmin) {
    return (
      <div className={ui.panel}>
        <EmptyState
          title="Administrator Access Required"
          description="Only full ADMIN accounts can manage staff roles, permissions, and security audit logs."
        />
      </div>
    );
  }

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify("Staff member added!");
      setModalOpen(false);
      setForm({ name: "", email: "", phone: "", password: "", role: "MODERATOR" });
      await load();
    } else {
      notify(json.error ?? "Unable to create staff account.", "error");
    }
  }

  async function updateStaff(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/staff/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      notify("Permissions updated.");
      await load();
    } else {
      notify(json.error ?? "Update failed.", "error");
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Admin Staff, Permissions &amp; Audit Logs</h2>
          <p className={ui.panelSub}>Manage administrator access, moderator roles, and traceable security logs.</p>
        </div>
        {tab === "staff" && (
          <button type="button" className={ui.btnPrimary} onClick={() => setModalOpen(true)}>
            <AddRoundedIcon fontSize="small" />
            Add Staff Member
          </button>
        )}
      </div>

      <div className={ui.subTabs}>
        <button type="button" className={`${ui.subTab} ${tab === "staff" ? ui.subTabActive : ""}`} onClick={() => setTab("staff")}>Staff &amp; Roles</button>
        <button type="button" className={`${ui.subTab} ${tab === "audit" ? ui.subTabActive : ""}`} onClick={() => setTab("audit")}>Audit Logs</button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : tab === "staff" ? (
        staff.length === 0 ? (
          <EmptyState title="No staff found" description="Add moderators or administrators." />
        ) : (
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className={ui.cellPrimary}>{s.name}</span>
                      <span className={ui.cellMuted}>{s.email}</span>
                    </td>
                    <td><StatusBadge label={s.role.name} tone={getStatusTone(s.role.name)} /></td>
                    <td><StatusBadge label={s.isActive ? "Active" : "Disabled"} tone={s.isActive ? "success" : "danger"} /></td>
                    <td>{formatDate(s.createdAt)}</td>
                    <td>
                      <div className={ui.rowActions}>
                        <button
                          type="button"
                          className={ui.btnSmall}
                          onClick={() =>
                            void updateStaff(s.id, {
                              role: s.role.name === "ADMIN" ? "MODERATOR" : "ADMIN",
                            })
                          }
                        >
                          Make {s.role.name === "ADMIN" ? "Moderator" : "Admin"}
                        </button>
                        <button
                          type="button"
                          className={`${ui.btnSmall} ${s.isActive ? ui.btnSmallDanger : ""}`}
                          onClick={() => void updateStaff(s.id, { isActive: !s.isActive })}
                        >
                          {s.isActive ? "Disable" : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className={ui.tableScroll}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Action</th>
                <th>Entity</th>
                <th>Actor</th>
                <th>IP</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id}>
                  <td><span className={styles.actionTag}>{a.action}</span></td>
                  <td>{a.entityType}</td>
                  <td>{a.user ? `${a.user.name} (${a.user.email})` : "System"}</td>
                  <td className={ui.cellMuted}>{a.ipAddress ?? "—"}</td>
                  <td>{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Add Admin / Moderator" onClose={() => setModalOpen(false)}>
        <form onSubmit={createStaff}>
          <div className={ui.formGrid}>
            <label className={ui.field}>
              <span className={ui.label}>Full Name *</span>
              <input required className={ui.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Email *</span>
              <input type="email" required className={ui.input} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Temporary Password *</span>
              <input type="password" required minLength={8} className={ui.input} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Role</span>
              <select className={ui.select} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as "ADMIN" | "MODERATOR" }))}>
                <option value="MODERATOR">Moderator (Catalog &amp; Moderation)</option>
                <option value="ADMIN">Admin (Full Access &amp; Refunds)</option>
              </select>
            </label>
          </div>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={ui.btnPrimary}>Create Account</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
