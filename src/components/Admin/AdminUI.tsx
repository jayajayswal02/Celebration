"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import styles from "./AdminUI.module.css";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral" | "gold";

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  return <span className={`${styles.badge} ${styles[`badge_${tone}`]}`}>{label}</span>;
}

export function getStatusTone(status: string): BadgeTone {
  const s = status.toUpperCase();
  if (["PAID", "CAPTURED", "ACTIVE", "PUBLISHED", "APPROVED", "CONFIRMED", "COMPLETED", "RESOLVED", "LIVE"].includes(s)) {
    return "success";
  }
  if (["PENDING", "DRAFT", "NEW", "CONTACTED", "PROPOSAL_SENT", "OPEN", "IN_PROGRESS", "UPCOMING", "AUTHORIZED", "MEDIUM"].includes(s)) {
    return "warning";
  }
  if (["FAILED", "FLAGGED", "DISABLED", "CANCELLED", "EXPIRED", "HIGH", "URGENT"].includes(s)) {
    return "danger";
  }
  if (["REFUNDED", "REDEEMED", "ADMIN", "MODERATOR"].includes(s)) {
    return "info";
  }
  return "neutral";
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "purple",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tone?: "purple" | "magenta" | "gold" | "success" | "info";
}) {
  return (
    <div className={styles.statCard}>
      <div className={styles.statTop}>
        <span className={styles.statLabel}>{label}</span>
        <span className={`${styles.statIcon} ${styles[`icon_${tone}`]}`}>{icon}</span>
      </div>
      <strong className={styles.statValue}>{value}</strong>
      {hint && <span className={styles.statHint}>{hint}</span>}
    </div>
  );
}

export function Toolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
  actions,
}: {
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarLeft}>
        {onSearchChange !== undefined && (
          <div className={styles.searchWrap}>
            <SearchIcon className={styles.searchIcon} fontSize="small" />
            <input
              type="search"
              value={search ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className={styles.searchInput}
            />
          </div>
        )}
        {filters}
      </div>
      {actions && <div className={styles.toolbarActions}>{actions}</div>}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  return (
    <div className={styles.pagination}>
      <span className={styles.pageMeta}>
        Page <strong>{page}</strong> of <strong>{Math.max(1, totalPages)}</strong> ({total} total)
      </span>
      <div className={styles.pageButtons}>
        <button
          type="button"
          className={styles.pageBtn}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeftRoundedIcon fontSize="small" />
          Prev
        </button>
        <button
          type="button"
          className={styles.pageBtn}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRightRoundedIcon fontSize="small" />
        </button>
      </div>
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  size = "md",
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.modalBackdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`${styles.modalCard} ${styles[`modal_${size}`]}`}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>{title}</h2>
                {subtitle && <p className={styles.modalSubtitle}>{subtitle}</p>}
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={onClose}
                aria-label="Close modal"
              >
                <CloseIcon fontSize="small" />
              </button>
            </div>
            <div className={styles.modalBody}>{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} size="sm">
      <div className={styles.confirmBody}>
        <div className={`${styles.confirmIcon} ${danger ? styles.confirmIconDanger : ""}`}>
          <WarningAmberRoundedIcon />
        </div>
        <p className={styles.confirmText}>{description}</p>
        <div className={styles.confirmActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className={danger ? styles.btnDanger : styles.btnPrimary}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LoadingState({ label = "Loading records..." }: { label?: string }) {
  return (
    <div className={styles.stateBox}>
      <div className={styles.spinner} />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.stateBox}>
      <strong className={styles.emptyTitle}>{title}</strong>
      <p className={styles.emptyDesc}>{description}</p>
      {action}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className={styles.errorBanner} role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className={styles.retryBtn} onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
