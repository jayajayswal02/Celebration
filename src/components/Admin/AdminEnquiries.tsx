"use client";

import React, { useCallback, useEffect, useState } from "react";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import RequestQuoteRoundedIcon from "@mui/icons-material/RequestQuoteRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import {
  ENQUIRY_OCCASIONS,
  ENQUIRY_STATUSES,
  ENQUIRY_STATUS_LABELS,
  type EnquiryHistoryEntry,
  type EnquiryStatusValue,
} from "@/lib/enquiry/validators";
import { formatDate, formatPrice } from "@/lib/format";
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Modal,
  Pagination,
  StatusBadge,
} from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminEnquiries.module.css";

interface EnquiryRow {
  id: string;
  enquiryNumber: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  occasion: string;
  status: EnquiryStatusValue;
  assignedToId: string | null;
  assignedToName: string | null;
  internalNotes: string | null;
  quotationAmount: number | null;
  quotationMessage: string | null;
  quotationSentAt: string | null;
  convertedOrderId: string | null;
  convertedOrderNum: string | null;
  history: EnquiryHistoryEntry[] | null;
  createdAt: string;
  updatedAt: string;
}

interface StaffOption {
  id: string;
  name: string;
  email: string;
}

interface ProductOption {
  id: string;
  title: string;
  price: number;
  discountPrice: number | null;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

function statusTone(
  status: EnquiryStatusValue
): "success" | "warning" | "danger" | "info" | "neutral" {
  switch (status) {
    case "CONVERTED":
      return "success";
    case "QUOTATION_SENT":
    case "IN_DISCUSSION":
      return "warning";
    case "REJECTED":
      return "danger";
    case "NEW":
    case "CONTACTED":
      return "info";
    default:
      return "neutral";
  }
}

export function AdminEnquiries({ isFullAdmin, notify }: Props) {
  const [items, setItems] = useState<EnquiryRow[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [occasionFilter, setOccasionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [selected, setSelected] = useState<EnquiryRow | null>(null);
  const [draftStatus, setDraftStatus] = useState<EnquiryStatusValue>("NEW");
  const [draftAssigneeId, setDraftAssigneeId] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteValidUntil, setQuoteValidUntil] = useState("");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [sendingQuote, setSendingQuote] = useState(false);

  const [convertProductId, setConvertProductId] = useState("");
  const [convertAmount, setConvertAmount] = useState("");
  const [convertTaxPercent, setConvertTaxPercent] = useState("18");
  const [converting, setConverting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EnquiryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "12",
      });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      if (occasionFilter) qs.set("occasion", occasionFilter);

      const res = await fetch(`/api/admin/enquiries?${qs.toString()}`);
      const json = (await res.json()) as {
        items?: EnquiryRow[];
        total?: number;
        totalPages?: number;
        statusCounts?: Record<string, number>;
        staff?: StaffOption[];
        products?: ProductOption[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Failed to load enquiries.");
      setItems(json.items ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
      setStatusCounts(json.statusCounts ?? {});
      setStaff(json.staff ?? []);
      setProducts(json.products ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load enquiries.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, occasionFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  function openEnquiry(row: EnquiryRow) {
    setSelected(row);
    setDraftStatus(row.status);
    setDraftAssigneeId(row.assignedToId ?? "");
    setDraftNotes(row.internalNotes ?? "");
    setQuoteAmount(row.quotationAmount ? String(row.quotationAmount) : "");
    setQuoteValidUntil("");
    setQuoteMessage(
      row.quotationMessage ??
        `Thank you for enquiring about your ${row.occasion}. Below is our custom proposal covering design, personalization, interactive features, and launch support.`
    );
    const defaultProduct = products[0];
    setConvertProductId(defaultProduct?.id ?? "");
    setConvertAmount(
      row.quotationAmount
        ? String(row.quotationAmount)
        : String(defaultProduct?.discountPrice ?? defaultProduct?.price ?? 0)
    );
    setConvertTaxPercent("18");
  }

  function replaceRow(updated: EnquiryRow) {
    setSelected(updated);
    setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    setDraftStatus(updated.status);
    setDraftAssigneeId(updated.assignedToId ?? "");
    setDraftNotes(updated.internalNotes ?? "");
  }

  async function saveMetadata() {
    if (!selected) return;
    setSavingMeta(true);
    try {
      const assignedStaff = staff.find((s) => s.id === draftAssigneeId) ?? null;
      const res = await fetch(`/api/admin/enquiries/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: draftStatus,
          assignedToId: assignedStaff?.id ?? null,
          assignedToName: assignedStaff?.name ?? null,
          internalNotes: draftNotes.trim() || null,
        }),
      });
      const json = (await res.json()) as { enquiry?: EnquiryRow; error?: string };
      if (!res.ok || !json.enquiry) throw new Error(json.error ?? "Update failed");
      replaceRow(json.enquiry);
      notify("Enquiry updated!");
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update enquiry", "error");
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleSendQuotation() {
    if (!selected) return;
    const numericAmount = Number(quoteAmount);
    if (!numericAmount || numericAmount <= 0) {
      notify("Enter a valid quotation amount.", "error");
      return;
    }
    setSendingQuote(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${selected.id}/quotation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Math.round(numericAmount),
          message: quoteMessage.trim(),
          validUntil: quoteValidUntil.trim(),
        }),
      });
      const json = (await res.json()) as {
        enquiry?: EnquiryRow;
        emailDelivered?: boolean;
        error?: string;
      };
      if (!res.ok || !json.enquiry) throw new Error(json.error ?? "Quotation failed");
      replaceRow(json.enquiry);
      setConvertAmount(String(Math.round(numericAmount)));
      notify(
        json.emailDelivered
          ? "Quotation emailed to customer!"
          : "Quotation saved (email logged in dev console)."
      );
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to send quotation", "error");
    } finally {
      setSendingQuote(false);
    }
  }

  async function handleConvertOrder() {
    if (!selected) return;
    const numericAmount = Number(convertAmount);
    if (Number.isNaN(numericAmount) || numericAmount < 0) {
      notify("Enter a valid order amount.", "error");
      return;
    }
    setConverting(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${selected.id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Math.round(numericAmount),
          productId: convertProductId || undefined,
          taxPercent: Number(convertTaxPercent) || 0,
        }),
      });
      const json = (await res.json()) as {
        enquiry?: EnquiryRow;
        order?: { orderNumber: string };
        error?: string;
      };
      if (!res.ok || !json.enquiry) throw new Error(json.error ?? "Conversion failed");
      replaceRow(json.enquiry);
      notify(`Converted to order ${json.order?.orderNumber ?? ""}!`);
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to convert enquiry", "error");
    } finally {
      setConverting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Delete failed");
      notify("Enquiry deleted.");
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete enquiry", "error");
    } finally {
      setDeleting(false);
    }
  }

  function handleExportCsv() {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (statusFilter) qs.set("status", statusFilter);
    if (occasionFilter) qs.set("occasion", occasionFilter);
    window.open(`/api/admin/enquiries/export?${qs.toString()}`, "_blank", "noopener");
  }

  const allCount = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Customer Enquiries</h2>
          <p className={ui.panelSub}>
            Manage custom celebration requests, assign staff, send email quotations, convert
            into orders, and export reports.
          </p>
        </div>
        <div className={ui.toolbarActions}>
          <button type="button" className={ui.btnSecondary} onClick={handleExportCsv}>
            <DownloadRoundedIcon fontSize="small" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className={styles.statusStrip}>
        <button
          type="button"
          className={`${styles.statusPill} ${statusFilter === "" ? styles.statusPillActive : ""}`}
          onClick={() => {
            setStatusFilter("");
            setPage(1);
          }}
        >
          <span>All</span>
          <span className={styles.statusPillCount}>{allCount}</span>
        </button>
        {ENQUIRY_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            className={`${styles.statusPill} ${
              statusFilter === st ? styles.statusPillActive : ""
            }`}
            onClick={() => {
              setStatusFilter(st);
              setPage(1);
            }}
          >
            <span>{ENQUIRY_STATUS_LABELS[st]}</span>
            <span className={styles.statusPillCount}>{statusCounts[st] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className={ui.toolbar}>
        <div className={ui.toolbarLeft}>
          <input
            type="search"
            className={ui.selectControl}
            placeholder="Search enquiry #, name, email, phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className={ui.selectControl}
            value={occasionFilter}
            onChange={(e) => {
              setOccasionFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by occasion"
          >
            <option value="">All Occasions</option>
            {ENQUIRY_OCCASIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingState label="Loading enquiries..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="No enquiries found"
          description="Customer enquiries submitted through the website will appear here automatically."
        />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Enquiry</th>
                  <th>Customer</th>
                  <th>Occasion</th>
                  <th>Status</th>
                  <th>Assigned</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className={styles.enqCode}>{row.enquiryNumber}</div>
                      <div className={styles.subMeta}>{formatDate(row.createdAt)}</div>
                    </td>
                    <td>
                      <strong>{row.fullName}</strong>
                      <div className={styles.subMeta}>{row.email}</div>
                      <div className={styles.subMeta}>{row.mobileNumber}</div>
                    </td>
                    <td>
                      <strong>{row.occasion}</strong>
                    </td>
                    <td>
                      <StatusBadge
                        label={ENQUIRY_STATUS_LABELS[row.status] ?? row.status}
                        tone={statusTone(row.status)}
                      />
                      {row.quotationAmount ? (
                        <div>
                          <span className={styles.quoteChip}>
                            Quote: {formatPrice(row.quotationAmount)}
                          </span>
                        </div>
                      ) : null}
                      {row.convertedOrderNum ? (
                        <div>
                          <span className={styles.orderChip}>{row.convertedOrderNum}</span>
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span className={styles.subMeta}>
                        {row.assignedToName ?? "Unassigned"}
                      </span>
                    </td>
                    <td>
                      <div className={ui.rowActions}>
                        <button
                          type="button"
                          className={ui.btnSecondary}
                          onClick={() => openEnquiry(row)}
                        >
                          <VisibilityRoundedIcon fontSize="small" />
                          Manage
                        </button>
                        {isFullAdmin && (
                          <button
                            type="button"
                            className={`${ui.btnSmall} ${ui.btnSmallDanger}`}
                            onClick={() => setDeleteTarget(row)}
                            title="Delete enquiry"
                            aria-label="Delete enquiry"
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Detail & Action Modal */}
      {selected && (
        <Modal
          open
          title={`${selected.enquiryNumber} — ${selected.fullName}`}
          onClose={() => setSelected(null)}
          size="lg"
        >
          <div className={styles.modalBody}>
            <div className={styles.summaryGrid}>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Customer</span>
                <span className={styles.summaryValue}>{selected.fullName}</span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Contact</span>
                <span className={styles.summaryValue}>
                  {selected.email} · {selected.mobileNumber}
                </span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Occasion</span>
                <span className={styles.summaryValue}>{selected.occasion}</span>
              </div>
            </div>

            {/* Status, Assignment & Internal Notes */}
            <div className={styles.sectionBox}>
              <h3 className={styles.sectionHeading}>Status, Assignment &amp; Notes</h3>
              <div className={styles.inlineRow}>
                <label className={ui.field}>
                  <span className={ui.label}>Enquiry Status</span>
                  <select
                    className={ui.select}
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as EnquiryStatusValue)}
                  >
                    {ENQUIRY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ENQUIRY_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={ui.field}>
                  <span className={ui.label}>Assign Staff</span>
                  <select
                    className={ui.select}
                    value={draftAssigneeId}
                    onChange={(e) => setDraftAssigneeId(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.email})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className={ui.field}>
                <span className={ui.label}>Internal Notes</span>
                <textarea
                  className={ui.textarea}
                  rows={3}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Add call notes, design ideas, follow-up reminders..."
                />
              </label>
              <div className={styles.actionRow}>
                <button
                  type="button"
                  className={ui.btnPrimary}
                  onClick={() => void saveMetadata()}
                  disabled={savingMeta}
                >
                  <SaveRoundedIcon fontSize="small" />
                  {savingMeta ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>

            {/* Send Quotation by Email */}
            <div className={`${styles.sectionBox} ${styles.sectionBoxTint}`}>
              <h3 className={styles.sectionHeading}>
                <RequestQuoteRoundedIcon fontSize="small" />
                Send Quotation by Email
              </h3>
              <div className={styles.inlineRow}>
                <label className={ui.field}>
                  <span className={ui.label}>Quoted Amount (INR)</span>
                  <input
                    type="number"
                    min={1}
                    className={ui.input}
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    placeholder="e.g. 4999"
                  />
                </label>
                <label className={ui.field}>
                  <span className={ui.label}>Valid Until (Optional)</span>
                  <input
                    type="date"
                    className={ui.input}
                    value={quoteValidUntil}
                    onChange={(e) => setQuoteValidUntil(e.target.value)}
                  />
                </label>
              </div>
              <label className={ui.field}>
                <span className={ui.label}>Quotation Breakdown / Message</span>
                <textarea
                  className={ui.textarea}
                  rows={3}
                  value={quoteMessage}
                  onChange={(e) => setQuoteMessage(e.target.value)}
                />
              </label>
              <div className={styles.actionRow}>
                {selected.quotationSentAt && (
                  <span className={styles.subMeta}>
                    Last sent: {formatDate(selected.quotationSentAt)} (
                    {formatPrice(selected.quotationAmount ?? 0)})
                  </span>
                )}
                <button
                  type="button"
                  className={ui.btnPrimary}
                  onClick={() => void handleSendQuotation()}
                  disabled={sendingQuote}
                >
                  <SendRoundedIcon fontSize="small" />
                  {sendingQuote ? "Sending..." : "Send Quotation Email"}
                </button>
              </div>
            </div>

            {/* Convert Enquiry to Customer Order */}
            <div className={styles.sectionBox}>
              <h3 className={styles.sectionHeading}>
                <ShoppingBagRoundedIcon fontSize="small" />
                Convert to Customer Order
              </h3>
              {selected.convertedOrderNum ? (
                <div className={styles.convertedNotice}>
                  Converted to Order {selected.convertedOrderNum}. You can track payment &amp;
                  fulfillment under Orders.
                </div>
              ) : (
                <>
                  <div className={styles.inlineRowThree}>
                    <label className={ui.field}>
                      <span className={ui.label}>Base Catalog Product</span>
                      <select
                        className={ui.select}
                        value={convertProductId}
                        onChange={(e) => setConvertProductId(e.target.value)}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} ({formatPrice(p.discountPrice ?? p.price)})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={ui.field}>
                      <span className={ui.label}>Order Subtotal (INR)</span>
                      <input
                        type="number"
                        min={0}
                        className={ui.input}
                        value={convertAmount}
                        onChange={(e) => setConvertAmount(e.target.value)}
                      />
                    </label>
                    <label className={ui.field}>
                      <span className={ui.label}>Tax / GST (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        className={ui.input}
                        value={convertTaxPercent}
                        onChange={(e) => setConvertTaxPercent(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className={styles.actionRow}>
                    <button
                      type="button"
                      className={ui.btnPrimary}
                      onClick={() => void handleConvertOrder()}
                      disabled={converting}
                    >
                      <ShoppingBagRoundedIcon fontSize="small" />
                      {converting ? "Creating Order..." : "Create Customer Order"}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* History Timeline */}
            <div className={styles.sectionBox}>
              <h3 className={styles.sectionHeading}>
                <HistoryRoundedIcon fontSize="small" />
                Enquiry History
              </h3>
              <div className={styles.historyList}>
                {Array.isArray(selected.history) && selected.history.length > 0 ? (
                  [...selected.history].reverse().map((ev) => (
                    <div key={ev.id} className={styles.historyItem}>
                      <div className={styles.historyTop}>
                        <span>{ev.action}</span>
                        <span className={styles.historyMeta}>
                          {ev.actor} · {formatDate(ev.timestamp)}
                        </span>
                      </div>
                      {ev.detail && <div className={styles.historyDetail}>{ev.detail}</div>}
                    </div>
                  ))
                ) : (
                  <p className={styles.subMeta}>No history entries recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete ${deleteTarget.enquiryNumber}?` : "Delete Enquiry"}
        description={
          deleteTarget
            ? `This will permanently remove the enquiry from ${deleteTarget.fullName}.`
            : ""
        }
        confirmLabel="Delete Enquiry"
        danger
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
