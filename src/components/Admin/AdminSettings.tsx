"use client";

import React, { useCallback, useEffect, useState } from "react";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import { EmptyState, ErrorBanner, LoadingState } from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminSettings.module.css";

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminSettings({ isFullAdmin, notify }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    siteName: "Celebration Treasure",
    tagline: "Every Celebration. One Destination.",
    supportEmail: "hello@celebrationtreasure.com",
    supportPhone: "+91 9876543210",
    currency: "INR",
    taxRatePercent: 18,
    announcementBanner: "",
    maintenanceMode: false,
    whatsappNumber: "",
    instagramUrl: "",
    pinterestUrl: "",
    youtubeUrl: "",
  });

  const load = useCallback(async () => {
    if (!isFullAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings");
      const json = (await res.json()) as { settings?: Record<string, unknown>; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load settings");
      if (json.settings) {
        setForm((prev) => ({
          ...prev,
          ...(json.settings as Partial<typeof prev>),
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, [isFullAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!isFullAdmin) {
    return (
      <div className={ui.panel}>
        <EmptyState
          title="Administrator Access Required"
          description="Only full ADMIN accounts can modify global website settings."
        />
      </div>
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            ...form,
            taxRatePercent: Number(form.taxRatePercent),
          },
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to save settings");
      notify("Website settings saved!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading settings..." />;

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Website Settings</h2>
          <p className={ui.panelSub}>Configure brand details, contact channels, tax rules, social links &amp; maintenance notice.</p>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <form onSubmit={save} className={styles.formWrap}>
        <div className={ui.formGrid}>
          <label className={ui.field}>
            <span className={ui.label}>Website Name</span>
            <input className={ui.input} value={form.siteName} onChange={(e) => setForm((f) => ({ ...f, siteName: e.target.value }))} />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Tagline</span>
            <input className={ui.input} value={form.tagline} onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))} />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Support Email</span>
            <input type="email" className={ui.input} value={form.supportEmail} onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))} />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Support Phone</span>
            <input className={ui.input} value={form.supportPhone} onChange={(e) => setForm((f) => ({ ...f, supportPhone: e.target.value }))} />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Default Currency</span>
            <select className={ui.select} value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </label>
          <label className={ui.field}>
            <span className={ui.label}>GST / Tax Rate (%)</span>
            <input type="number" min={0} max={50} className={ui.input} value={form.taxRatePercent} onChange={(e) => setForm((f) => ({ ...f, taxRatePercent: Number(e.target.value) }))} />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>WhatsApp Number</span>
            <input className={ui.input} value={form.whatsappNumber} onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))} placeholder="International format, e.g. +91 9876543210" />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Instagram URL</span>
            <input className={ui.input} value={form.instagramUrl} onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))} placeholder="https://instagram.com/..." />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Pinterest URL</span>
            <input className={ui.input} value={form.pinterestUrl} onChange={(e) => setForm((f) => ({ ...f, pinterestUrl: e.target.value }))} placeholder="https://pinterest.com/..." />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>YouTube URL</span>
            <input className={ui.input} value={form.youtubeUrl} onChange={(e) => setForm((f) => ({ ...f, youtubeUrl: e.target.value }))} placeholder="https://youtube.com/..." />
          </label>
          <label className={`${ui.field} ${ui.formFull}`}>
            <span className={ui.label}>Site-Wide Announcement Banner</span>
            <input className={ui.input} value={form.announcementBanner} onChange={(e) => setForm((f) => ({ ...f, announcementBanner: e.target.value }))} placeholder="Use code CELEBRATE20 for 20% off!" />
          </label>
          <label className={`${ui.checkboxRow} ${ui.formFull}`}>
            <input type="checkbox" checked={form.maintenanceMode} onChange={(e) => setForm((f) => ({ ...f, maintenanceMode: e.target.checked }))} />
            <span>Enable Maintenance Notice</span>
          </label>
        </div>

        <div className={ui.formFooter}>
          <button type="submit" className={ui.btnPrimary} disabled={saving}>
            <SaveRoundedIcon fontSize="small" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
