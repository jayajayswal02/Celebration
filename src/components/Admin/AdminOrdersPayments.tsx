"use client";

import React, { useCallback, useEffect, useState } from "react";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";
import { formatDate, formatPrice } from "@/lib/format";
import {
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
import styles from "./AdminOrdersPayments.module.css";

interface OrderRow {
  id: string;
  orderNumber: string;
  billingName: string;
  billingEmail: string;
  billingPhone: string | null;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: Array<{ id: string; productTitle: string; quantity: number; unitPrice: number; totalPrice: number }>;
  coupon?: { code: string } | null;
}

interface PaymentRow {
  id: string;
  provider: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amount: number;
  status: string;
  createdAt: string;
  order: { id: string; orderNumber: string; billingName: string; status: string };
  user: { name: string; email: string };
}

interface Props {
  mode: "orders" | "payments";
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminOrdersPayments({ mode, isFullAdmin, notify }: Props) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [invoiceOrder, setInvoiceOrder] = useState<OrderRow | null>(null);
  const [refundTarget, setRefundTarget] = useState<PaymentRow | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const endpoint = mode === "orders" ? "/api/admin/orders" : "/api/admin/payments";
      const res = await fetch(`${endpoint}?${qs.toString()}`);
      const json = (await res.json()) as {
        items?: OrderRow[] | PaymentRow[];
        total?: number;
        totalPages?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? `Failed to load ${mode}`);
      if (mode === "orders") setOrders((json.items as OrderRow[]) ?? []);
      else setPayments((json.items as PaymentRow[]) ?? []);
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to load ${mode}.`);
    } finally {
      setLoading(false);
    }
  }, [mode, page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  async function updateOrderStatus(id: string, status: string) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) {
      notify(`Order marked as ${status}.`);
      await load();
    } else {
      notify(json.error ?? "Failed to update order.", "error");
    }
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const res = await fetch(`/api/admin/payments/${refundTarget.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: refundReason.trim() }),
      });
      const json = (await res.json()) as { error?: string; gatewayRefunded?: boolean };
      if (!res.ok) throw new Error(json.error ?? "Refund failed");
      notify(
        json.gatewayRefunded
          ? "Refund processed via Razorpay & recorded!"
          : "Refund recorded in database (configure Razorpay keys for live payout)."
      );
      setRefundTarget(null);
      setRefundReason("");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Refund failed", "error");
    } finally {
      setRefunding(false);
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>{mode === "orders" ? "Orders Management" : "Payments & Refunds"}</h2>
          <p className={ui.panelSub}>
            {mode === "orders"
              ? "Inspect order items, generate invoices, update status, or cancel orders."
              : "Verify transaction records and execute server-validated refunds."}
          </p>
        </div>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder={mode === "orders" ? "Search order # or customer..." : "Search payment ID or order #..."}
        filters={
          <select className={ui.selectControl} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {mode === "orders" ? (
              <>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="FAILED">Failed</option>
                <option value="REFUNDED">Refunded</option>
                <option value="CANCELLED">Cancelled</option>
              </>
            ) : (
              <>
                <option value="CAPTURED">Captured</option>
                <option value="AUTHORIZED">Authorized</option>
                <option value="CREATED">Created</option>
                <option value="FAILED">Failed</option>
                <option value="REFUNDED">Refunded</option>
              </>
            )}
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : mode === "orders" ? (
        orders.length === 0 ? (
          <EmptyState title="No orders found" description="Customer orders will appear here after checkout." />
        ) : (
          <>
            <div className={ui.tableScroll}>
              <table className={ui.table}>
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <span className={ui.cellPrimary}>{o.orderNumber}</span>
                        <span className={ui.cellMuted}>{formatDate(o.createdAt)}</span>
                      </td>
                      <td>
                        <span className={ui.cellPrimary}>{o.billingName}</span>
                        <span className={ui.cellMuted}>{o.billingEmail}</span>
                      </td>
                      <td>{o.items.length} item{o.items.length === 1 ? "" : "s"}</td>
                      <td><strong>{formatPrice(o.totalAmount)}</strong></td>
                      <td><StatusBadge label={o.status} tone={getStatusTone(o.status)} /></td>
                      <td>
                        <div className={ui.rowActions}>
                          <button type="button" className={ui.btnSmall} onClick={() => setInvoiceOrder(o)}>Invoice</button>
                          {isFullAdmin && o.status === "PENDING" && (
                            <button type="button" className={`${ui.btnSmall} ${ui.btnSmallDanger}`} onClick={() => void updateOrderStatus(o.id, "CANCELLED")}>Cancel</button>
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
        )
      ) : payments.length === 0 ? (
        <EmptyState title="No payment records found" description="Razorpay payment logs and refunds will appear here." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Transaction ID</th>
                  <th>Payer</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className={ui.cellPrimary}>{p.order.orderNumber}</span>
                      <span className={ui.cellMuted}>{formatDate(p.createdAt)}</span>
                    </td>
                    <td>
                      <span className={styles.mono}>{p.razorpayPaymentId ?? "—"}</span>
                      <span className={ui.cellMuted}>{p.razorpayOrderId}</span>
                    </td>
                    <td>
                      <span className={ui.cellPrimary}>{p.user.name}</span>
                      <span className={ui.cellMuted}>{p.user.email}</span>
                    </td>
                    <td><strong>{formatPrice(p.amount)}</strong></td>
                    <td><StatusBadge label={p.status} tone={getStatusTone(p.status)} /></td>
                    <td>
                      {isFullAdmin && (p.status === "CAPTURED" || p.status === "AUTHORIZED") && (
                        <button
                          type="button"
                          className={`${ui.btnSmall} ${ui.btnSmallDanger}`}
                          onClick={() => setRefundTarget(p)}
                        >
                          Issue Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      <Modal open={Boolean(invoiceOrder)} title={`Invoice ${invoiceOrder?.orderNumber ?? ""}`} onClose={() => setInvoiceOrder(null)} size="md">
        {invoiceOrder && (
          <div className={styles.invoice}>
            <div className={styles.invoiceHead}>
              <div>
                <strong>Celebration Treasure</strong>
                <p className={ui.cellMuted}>Billed to: {invoiceOrder.billingName}</p>
                <p className={ui.cellMuted}>{invoiceOrder.billingEmail}</p>
              </div>
              <div className={styles.invoiceMeta}>
                <StatusBadge label={invoiceOrder.status} tone={getStatusTone(invoiceOrder.status)} />
                <span className={ui.cellMuted}>{formatDate(invoiceOrder.createdAt)}</span>
              </div>
            </div>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((it) => (
                  <tr key={it.id}>
                    <td>{it.productTitle}</td>
                    <td>{it.quantity}</td>
                    <td>{formatPrice(it.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={styles.totals}>
              <div><span>Subtotal</span><strong>{formatPrice(invoiceOrder.subtotal)}</strong></div>
              <div><span>Discount</span><strong>−{formatPrice(invoiceOrder.discountAmount)}</strong></div>
              <div><span>Tax</span><strong>{formatPrice(invoiceOrder.taxAmount)}</strong></div>
              <div className={styles.grandTotal}><span>Total Paid</span><strong>{formatPrice(invoiceOrder.totalAmount)}</strong></div>
            </div>
            <div className={ui.formFooter}>
              <button type="button" className={ui.btnPrimary} onClick={() => window.print()}>
                <PrintRoundedIcon fontSize="small" />
                Print Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(refundTarget)} title="Issue Verified Refund" subtitle={`Order ${refundTarget?.order.orderNumber ?? ""}`} onClose={() => setRefundTarget(null)} size="sm">
        <form onSubmit={submitRefund}>
          <p className={styles.refundNote}>
            Refund <strong>{formatPrice(refundTarget?.amount ?? 0)}</strong> to {refundTarget?.user.email}. This operation is server-validated and audited.
          </p>
          <label className={ui.field}>
            <span className={ui.label}>Refund Reason *</span>
            <textarea required className={ui.textarea} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Customer request, duplicate charge, etc." />
          </label>
          <div className={ui.formFooter}>
            <button type="button" className={ui.btnSecondary} onClick={() => setRefundTarget(null)}>Cancel</button>
            <button type="submit" className={ui.btnDanger} disabled={refunding}>{refunding ? "Processing..." : "Confirm Refund"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
