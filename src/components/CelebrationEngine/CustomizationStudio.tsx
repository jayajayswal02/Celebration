"use client";

import React, { useState } from "react";
import Link from "next/link";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import PublicIcon from "@mui/icons-material/Public";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import { CelebrationExperienceRenderer } from "@/components/CelebrationEngine/CelebrationExperienceRenderer";
import { CELEBRATION_THEMES } from "@/config/catalog-data";
import { useStore } from "@/components/common/StoreProvider";
import type { CelebrationCustomData } from "@/types";
import styles from "./CustomizationStudio.module.css";

interface Props {
  celebration: {
    id: string;
    uniqueSlug: string;
    title: string;
    occasionType: string;
    themeKey: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "FLAGGED";
    isPublic: boolean;
    passcode: string | null;
    eventDate: string | null;
    venue: string | null;
    customData: CelebrationCustomData;
  };
}

export function CustomizationStudio({ celebration }: Props) {
  const { showToast } = useStore();
  const [title, setTitle] = useState(celebration.title);
  const [uniqueSlug, setUniqueSlug] = useState(celebration.uniqueSlug);
  const [themeKey, setThemeKey] = useState(celebration.themeKey);
  const [status, setStatus] = useState(celebration.status);
  const [eventDate, setEventDate] = useState(
    celebration.eventDate ? celebration.eventDate.slice(0, 10) : ""
  );
  const [venue, setVenue] = useState(celebration.venue ?? "");
  const [passcode, setPasscode] = useState(celebration.passcode ?? "");
  const [customData, setCustomData] = useState<CelebrationCustomData>(
    celebration.customData
  );
  const [saving, setSaving] = useState(false);

  // Invite participant
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  function updateField<K extends keyof CelebrationCustomData>(
    key: K,
    value: CelebrationCustomData[K]
  ) {
    setCustomData((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(nextStatus?: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    try {
      const targetStatus =
        nextStatus ?? (status === "FLAGGED" ? "DRAFT" : status);
      const res = await fetch(`/api/celebrations/${celebration.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          uniqueSlug,
          themeKey,
          status: targetStatus,
          eventDate: eventDate || null,
          venue: venue || null,
          passcode: passcode || null,
          customData,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to save changes.", "error");
      } else {
        setStatus(data.celebration.status);
        showToast(
          targetStatus === "PUBLISHED"
            ? "Celebration published live!"
            : "Celebration saved successfully!"
        );
      }
    } catch {
      showToast("Network error while saving.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteName.trim()) return;
    setInviting(true);
    try {
      const res = await fetch(
        `/api/celebrations/${celebration.id}/participants`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: inviteName.trim(),
            email: inviteEmail.trim() || undefined,
          }),
        }
      );
      const data = await res.json();
      if (res.ok) {
        showToast(`Invitation created for ${inviteName}!`);
        setInviteName("");
        setInviteEmail("");
      } else {
        showToast(data.error ?? "Unable to invite participant.", "error");
      }
    } finally {
      setInviting(false);
    }
  }

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <div className={styles.topBar}>
        <div className={styles.topLeft}>
          <Link href="/dashboard?tab=celebrations" className={styles.backLink}>
            <ArrowBackIcon fontSize="small" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className={styles.title}>Customize: {title}</h1>
        </div>

        <div className={styles.topActions}>
          <Link
            href={`/celebrate/${uniqueSlug}`}
            target="_blank"
            className={styles.secondaryBtn}
          >
            Open Live Page
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("DRAFT")}
            className={styles.secondaryBtn}
          >
            <SaveOutlinedIcon fontSize="small" />
            <span>{saving ? "Saving..." : "Save Draft"}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("PUBLISHED")}
            className={styles.primaryBtn}
          >
            <PublicIcon fontSize="small" />
            <span>Publish Live</span>
          </button>
        </div>
      </div>

      <div className={styles.studioGrid}>
        {/* Left Customization Form */}
        <div className={styles.editorCol}>
          <section className={styles.card}>
            <h2>Experience Details &amp; Theme</h2>
            <div className={styles.fieldGrid}>
              <label className={styles.label}>
                Celebration Title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={styles.input}
                />
              </label>

              <label className={styles.label}>
                Shareable URL Slug (/celebrate/...)
                <input
                  type="text"
                  value={uniqueSlug}
                  onChange={(e) => setUniqueSlug(e.target.value.toLowerCase())}
                  className={styles.input}
                />
              </label>

              <label className={styles.label}>
                Color Theme
                <select
                  value={themeKey}
                  onChange={(e) => setThemeKey(e.target.value)}
                  className={styles.input}
                >
                  {CELEBRATION_THEMES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.label}>
                Event Date
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={styles.input}
                />
              </label>

              <label className={styles.label}>
                Venue / Location
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className={styles.input}
                />
              </label>

              <label className={styles.label}>
                Optional Passcode Lock
                <input
                  type="text"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Leave empty for public access"
                  className={styles.input}
                />
              </label>
            </div>
          </section>

          <section className={styles.card}>
            <h2>Personalized Copy &amp; Modules</h2>
            <div className={styles.fieldGrid}>
              <label className={styles.label}>
                Hero Headline
                <input
                  type="text"
                  value={customData.headline ?? ""}
                  onChange={(e) => updateField("headline", e.target.value)}
                  className={styles.input}
                />
              </label>
              <label className={styles.label}>
                Subtitle / Tagline
                <input
                  type="text"
                  value={customData.subheadline ?? ""}
                  onChange={(e) => updateField("subheadline", e.target.value)}
                  className={styles.input}
                />
              </label>
              <label className={styles.label}>
                From / Signature Name
                <input
                  type="text"
                  value={customData.senderName ?? ""}
                  onChange={(e) => updateField("senderName", e.target.value)}
                  className={styles.input}
                />
              </label>
              <label className={styles.label}>
                Heartfelt Welcome Message
                <textarea
                  rows={4}
                  value={customData.loveMessage ?? ""}
                  onChange={(e) => updateField("loveMessage", e.target.value)}
                  className={styles.textarea}
                />
              </label>

              <div className={styles.togglesRow}>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={customData.enableCountdown !== false}
                    onChange={(e) => updateField("enableCountdown", e.target.checked)}
                  />
                  <span>Countdown Timer</span>
                </label>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={customData.enableGuestbook !== false}
                    onChange={(e) => updateField("enableGuestbook", e.target.checked)}
                  />
                  <span>Digital Guestbook</span>
                </label>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={customData.enableRsvp !== false}
                    onChange={(e) => updateField("enableRsvp", e.target.checked)}
                  />
                  <span>Guest RSVP</span>
                </label>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={customData.enableQuiz !== false}
                    onChange={(e) => updateField("enableQuiz", e.target.checked)}
                  />
                  <span>Interactive Quiz</span>
                </label>
              </div>
            </div>
          </section>

          <section className={styles.card}>
            <h2>Invite Guests &amp; Co-Hosts</h2>
            <form onSubmit={handleInvite} className={styles.inviteForm}>
              <input
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Guest Name"
                className={styles.input}
              />
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Guest Email (optional)"
                className={styles.input}
              />
              <button
                type="submit"
                disabled={inviting}
                className={styles.secondaryBtn}
              >
                <PersonAddOutlinedIcon fontSize="small" />
                <span>{inviting ? "Sending..." : "Send Invite"}</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right Live Preview */}
        <div className={styles.previewCol}>
          <div className={styles.previewLabel}>Live Interactive Preview</div>
          <CelebrationExperienceRenderer
            celebrationId={celebration.id}
            title={title}
            occasionType={celebration.occasionType}
            themeKey={themeKey}
            eventDate={eventDate || null}
            venue={venue || null}
            customData={customData}
            isDemoMode
          />
        </div>
      </div>
    </div>
  );
}
