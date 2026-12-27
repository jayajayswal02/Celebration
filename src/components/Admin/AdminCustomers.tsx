"use client";

import React, { useCallback, useEffect, useState } from "react";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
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
import styles from "./AdminCustomers.module.css";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  _count: { orders: number; celebrations: number; reviews: number };
}

interface CustomerDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  orders: Array<{ id: string; orderNumber: string; totalAmount: number; status: string; createdAt: string }>;
  celebrations: Array<{ id: string; title: string; uniqueSlug: string; status: string; viewCount: number }>;
}

interface TicketReply {
  id: string;
  sentBy: string;
  sentAt: string;
  message: string;
  delivered: boolean;
}

interface StaffOption {
  id: string;
  name: string;
  email: string;
}

interface TicketRow {
  id: string;
  ticketNumber: string | null;
  customerName: string;
  customerEmail: string;
  category: string;
  orderId: string | null;
  subject: string;
  message: string;
  priority: string;
  status: string;
  assignedToId: string | null;
  assignedToName: string | null;
  adminNotes: string | null;
  replies: TicketReply[] | null;
  lastRepliedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

interface Props {
  isFullAdmin: boolean;
  notify: (msg: string, tone?: "success" | "error") => void;
}

export function AdminCustomers({ isFullAdmin, notify }: Props) {
  const [subTab, setSubTab] = useState<"customers" | "tickets">("customers");
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [activeTicket, setActiveTicket] = useState<TicketRow | null>(null);
  const [ticketStatus, setTicketStatus] = useState("IN_PROGRESS");
  const [ticketPriority, setTicketPriority] = useState("MEDIUM");
  const [assignedToId, setAssignedToId] = useState("");
  const [ticketNotes, setTicketNotes] = useState("");
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) qs.set("search", search.trim());
      if (subTab === "tickets") {
        if (statusFilter) qs.set("status", statusFilter);
        if (priorityFilter) qs.set("priority", priorityFilter);
      }
      const url = subTab === "customers" ? `/api/admin/customers?${qs}` : `/api/admin/tickets?${qs}`;
      const res = await fetch(url);
      const json = (await res.json()) as {
        items?: CustomerRow[] | TicketRow[];
        staff?: StaffOption[];
        total?: number;
        totalPages?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Failed to load data");
      if (subTab === "customers") {
        setCustomers((json.items as CustomerRow[]) ?? []);
      } else {
        setTickets((json.items as TicketRow[]) ?? []);
        setStaffList(json.staff ?? []);
      }
      setTotal(json.total ?? 0);
      setTotalPages(json.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }, [page, priorityFilter, search, statusFilter, subTab]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 160);
    return () => clearTimeout(t);
  }, [load]);

  async function viewCustomer(id: string) {
    const res = await fetch(`/api/admin/customers/${id}`);
    const json = (await res.json()) as { customer?: CustomerDetail };
    if (res.ok && json.customer) setDetail(json.customer);
  }

  async function toggleActive(c: CustomerRow) {
    const res = await fetch(`/api/admin/customers/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) {
      notify(c.isActive ? "Customer suspended." : "Customer reactivated.");
      await load();
    } else {
      notify("Unable to update account.", "error");
    }
  }

  function openTicket(t: TicketRow) {
    setActiveTicket(t);
    setTicketStatus(t.status);
    setTicketPriority(t.priority);
    setAssignedToId(t.assignedToId ?? "");
    setTicketNotes(t.adminNotes ?? "");
    setReplyText("");
  }

  async function saveTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTicket) return;
    const assigned = staffList.find((s) => s.id === assignedToId);
    const res = await fetch(`/api/admin/tickets/${activeTicket.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: ticketStatus,
        priority: ticketPriority,
        assignedToId: assigned ? assigned.id : null,
        assignedToName: assigned ? assigned.name : null,
        adminNotes: ticketNotes,
      }),
    });
    const json = (await res.json()) as { ticket?: TicketRow; error?: string };
    if (res.ok && json.ticket) {
      setActiveTicket(json.ticket);
      notify("Support inquiry updated.");
      await load();
    } else {
      notify(json.error ?? "Failed to update ticket.", "error");
    }
  }

  async function sendReply() {
    if (!activeTicket || replyText.trim().length < 3) {
      notify("Please enter a reply message (at least 3 characters).", "error");
      return;
    }
    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/tickets/${activeTicket.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: replyText.trim(),
          nextStatus: ticketStatus === "OPEN" ? "IN_PROGRESS" : ticketStatus,
        }),
      });
      const json = (await res.json()) as { ticket?: TicketRow; emailDelivered?: boolean; error?: string };
      if (!res.ok || !json.ticket) throw new Error(json.error ?? "Failed to send reply");
      setActiveTicket(json.ticket);
      setTicketStatus(json.ticket.status);
      setReplyText("");
      notify(json.emailDelivered ? "Email reply sent to customer!" : "Reply logged (email provider offline).");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to send reply.", "error");
    } finally {
      setSendingReply(false);
    }
  }

  return (
    <div className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2 className={ui.panelTitle}>Customers &amp; Support Inquiries</h2>
          <p className={ui.panelSub}>View profiles, orders, celebrations, contact form inquiries, assignments &amp; email replies.</p>
        </div>
      </div>

      <div className={ui.subTabs}>
        <button
          type="button"
          className={`${ui.subTab} ${subTab === "customers" ? ui.subTabActive : ""}`}
          onClick={() => { setSubTab("customers"); setPage(1); }}
        >
          Customers
        </button>
        <button
          type="button"
          className={`${ui.subTab} ${subTab === "tickets" ? ui.subTabActive : ""}`}
          onClick={() => { setSubTab("tickets"); setPage(1); }}
        >
          Support Requests
        </button>
      </div>

      <Toolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder={subTab === "customers" ? "Search customer name or email..." : "Search ticket #, name, email, order ID..."}
        filters={
          subTab === "tickets" ? (
            <>
              <select className={ui.selectControl} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option value="">All Status</option>
                <option value="OPEN">New / Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
              <select className={ui.selectControl} value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}>
                <option value="">All Priority</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </>
          ) : undefined
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingState />
      ) : subTab === "customers" ? (
        customers.length === 0 ? (
          <EmptyState title="No customers found" description="Registered customer accounts will appear here." />
        ) : (
          <>
            <div className={ui.tableScroll}>
              <table className={ui.table}>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Orders</th>
                    <th>Celebrations</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className={ui.cellPrimary}>{c.name}</span>
                        <span className={ui.cellMuted}>{c.email}</span>
                      </td>
                      <td>{c._count.orders}</td>
                      <td>{c._count.celebrations}</td>
                      <td>{formatDate(c.createdAt)}</td>
                      <td><StatusBadge label={c.isActive ? "Active" : "Suspended"} tone={c.isActive ? "success" : "danger"} /></td>
                      <td>
                        <div className={ui.rowActions}>
                          <button type="button" className={ui.btnSmall} onClick={() => void viewCustomer(c.id)}>Profile</button>
                          {isFullAdmin && (
                            <button type="button" className={`${ui.btnSmall} ${c.isActive ? ui.btnSmallDanger : ""}`} onClick={() => void toggleActive(c)}>
                              {c.isActive ? "Suspend" : "Activate"}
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
        )
      ) : tickets.length === 0 ? (
        <EmptyState title="No support inquiries" description="Messages submitted from the Contact Us page will appear here." />
      ) : (
        <>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Ticket &amp; Category</th>
                  <th>Customer</th>
                  <th>Assigned</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Dates</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span className={styles.ticketCode}>{t.ticketNumber ?? t.id.slice(0, 8).toUpperCase()}</span>
                      <span className={ui.cellPrimary}>{t.category || t.subject}</span>
                      {t.orderId && <span className={ui.cellMuted}>Order: {t.orderId}</span>}
                    </td>
                    <td>
                      <span className={ui.cellPrimary}>{t.customerName}</span>
                      <span className={ui.cellMuted}>{t.customerEmail}</span>
                    </td>
                    <td>{t.assignedToName ?? "Unassigned"}</td>
                    <td><StatusBadge label={t.priority} tone={getStatusTone(t.priority)} /></td>
                    <td><StatusBadge label={t.status === "OPEN" ? "NEW" : t.status.replace("_", " ")} tone={getStatusTone(t.status)} /></td>
                    <td>
                      <span className={ui.cellMuted}>Created: {formatDate(t.createdAt)}</span>
                      {t.resolvedAt && <span className={ui.cellMuted}>Resolved: {formatDate(t.resolvedAt)}</span>}
                    </td>
                    <td>
                      <button type="button" className={ui.btnSmall} onClick={() => openTicket(t)}>
                        View &amp; Reply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      <Modal open={Boolean(detail)} title={detail?.name ?? "Customer Profile"} subtitle={detail?.email} onClose={() => setDetail(null)} size="lg">
        {detail && (
          <div className={styles.detailGrid}>
            <div>
              <h3 className={styles.sectionHeading}>Recent Orders ({detail.orders.length})</h3>
              <ul className={styles.list}>
                {detail.orders.length === 0 ? <li className={ui.cellMuted}>No purchases yet.</li> : detail.orders.map((o) => (
                  <li key={o.id} className={styles.listItem}>
                    <span>{o.orderNumber} · {formatDate(o.createdAt)}</span>
                    <strong>{formatPrice(o.totalAmount)} ({o.status})</strong>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className={styles.sectionHeading}>Celebrations ({detail.celebrations.length})</h3>
              <ul className={styles.list}>
                {detail.celebrations.length === 0 ? <li className={ui.cellMuted}>No celebrations created.</li> : detail.celebrations.map((c) => (
                  <li key={c.id} className={styles.listItem}>
                    <span>{c.title}</span>
                    <StatusBadge label={c.status} tone={getStatusTone(c.status)} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(activeTicket)}
        title={`Inquiry ${activeTicket?.ticketNumber ?? ""}`}
        subtitle={activeTicket ? `${activeTicket.customerName} · ${activeTicket.customerEmail}` : ""}
        onClose={() => setActiveTicket(null)}
        size="lg"
      >
        {activeTicket && (
          <div className={styles.ticketModal}>
            <div className={styles.ticketMetaRow}>
              <StatusBadge label={activeTicket.category || activeTicket.subject} tone="gold" />
              {activeTicket.orderId && <StatusBadge label={`Order: ${activeTicket.orderId}`} tone="info" />}
              <span className={ui.cellMuted}>Created {formatDate(activeTicket.createdAt)}</span>
              {activeTicket.resolvedAt && (
                <span className={ui.cellMuted}>Resolved {formatDate(activeTicket.resolvedAt)}</span>
              )}
            </div>

            <div className={styles.ticketMsg}>
              <strong>Customer Message:</strong>
              <p>{activeTicket.message}</p>
            </div>

            <form onSubmit={saveTicket}>
              <div className={ui.formGrid}>
                <label className={ui.field}>
                  <span className={ui.label}>Status</span>
                  <select className={ui.select} value={ticketStatus} onChange={(e) => setTicketStatus(e.target.value)}>
                    <option value="OPEN">New / Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </label>
                <label className={ui.field}>
                  <span className={ui.label}>Priority</span>
                  <select className={ui.select} value={ticketPriority} onChange={(e) => setTicketPriority(e.target.value)}>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </label>
                <label className={`${ui.field} ${ui.formFull}`}>
                  <span className={ui.label}>Assign to Support Staff</span>
                  <select className={ui.select} value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
                    <option value="">Unassigned</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                    ))}
                  </select>
                </label>
                <label className={`${ui.field} ${ui.formFull}`}>
                  <span className={ui.label}>Internal Admin Notes</span>
                  <textarea className={ui.textarea} value={ticketNotes} onChange={(e) => setTicketNotes(e.target.value)} placeholder="Private notes visible only to support staff..." />
                </label>
              </div>
              <div className={styles.saveInlineRow}>
                <button type="submit" className={ui.btnSecondary}>Save Status, Assignment &amp; Notes</button>
              </div>
            </form>

            {Array.isArray(activeTicket.replies) && activeTicket.replies.length > 0 && (
              <div className={styles.replyHistory}>
                <h3 className={styles.sectionHeading}>Email Reply History</h3>
                {activeTicket.replies.map((rep) => (
                  <div key={rep.id} className={styles.replyItem}>
                    <div className={styles.replyHead}>
                      <strong>{rep.sentBy}</strong>
                      <span className={ui.cellMuted}>{formatDate(rep.sentAt)}</span>
                    </div>
                    <p>{rep.message}</p>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.replyBox}>
              <h3 className={styles.sectionHeading}>Reply to Customer by Email</h3>
              <textarea
                className={ui.textarea}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Write your reply to ${activeTicket.customerEmail}...`}
              />
              <div className={ui.formFooter}>
                <button type="button" className={ui.btnSecondary} onClick={() => setActiveTicket(null)}>
                  Close
                </button>
                <button type="button" className={ui.btnPrimary} disabled={sendingReply} onClick={() => void sendReply()}>
                  <SendRoundedIcon fontSize="small" />
                  {sendingReply ? "Sending..." : "Send Email Reply"}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
