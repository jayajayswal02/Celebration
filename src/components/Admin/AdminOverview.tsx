"use client";

import React, { useCallback, useEffect, useState } from "react";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import CelebrationRoundedIcon from "@mui/icons-material/CelebrationRounded";
import SportsEsportsRoundedIcon from "@mui/icons-material/SportsEsportsRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { formatDate, formatPrice } from "@/lib/format";
import type { AdminSectionId, OverviewData } from "@/lib/admin/types";
import { ErrorBanner, LoadingState, StatCard, StatusBadge, getStatusTone } from "./AdminUI";
import { OrdersBarChart, OrderStatusDonut, RevenueLineChart } from "./AdminCharts";
import ui from "./AdminUI.module.css";
import styles from "./AdminOverview.module.css";

interface Props {
  onNavigate: (section: AdminSectionId) => void;
  onUnreadCount?: (count: number) => void;
}

export function AdminOverview({ onNavigate, onUnreadCount }: Props) {
  const [range, setRange] = useState<"12m" | "30d">("12m");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/overview?range=${range}`);
      const json = (await res.json()) as OverviewData & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to load overview");
      setData(json);
      onUnreadCount?.(json.unreadNotifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, [onUnreadCount, range]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState label="Loading platform analytics..." />;
  if (error) return <ErrorBanner message={error} onRetry={() => void load()} />;
  if (!data) return null;

  const { kpis } = data;

  return (
    <div className={styles.wrap}>
      {!data.dbConfigured && (
        <div className={styles.dbNotice}>
          <strong>Database Connection Needed:</strong> Set <code>DATABASE_URL</code> in <code>.env</code> and run <code>npm run db:push && npm run db:seed</code> to populate live Neon PostgreSQL metrics and records.
        </div>
      )}

      <div className={styles.kpiGrid}>
        <StatCard label="Total Revenue" value={formatPrice(kpis.totalRevenue)} hint={`${kpis.paidOrders} paid orders`} icon={<PaymentsRoundedIcon fontSize="small" />} tone="purple" />
        <StatCard label="Total Orders" value={kpis.totalOrders} hint="All time orders" icon={<ShoppingBagRoundedIcon fontSize="small" />} tone="magenta" />
        <StatCard label="Total Customers" value={kpis.totalCustomers} hint="Registered buyers" icon={<PeopleRoundedIcon fontSize="small" />} tone="info" />
        <StatCard label="Total Products" value={kpis.totalProducts} hint="Catalog listings" icon={<Inventory2RoundedIcon fontSize="small" />} tone="gold" />
        <StatCard label="Active Celebrations" value={kpis.activeCelebrations} hint="Published websites" icon={<CelebrationRoundedIcon fontSize="small" />} tone="success" />
        <StatCard label="Game Purchases" value={kpis.totalGamePurchases} hint="Paid game unlocks" icon={<SportsEsportsRoundedIcon fontSize="small" />} tone="purple" />
        <StatCard label="Pending Orders" value={kpis.pendingOrders} hint="Awaiting payment" icon={<PendingActionsRoundedIcon fontSize="small" />} tone="gold" />
        <StatCard label="Completed Paid" value={kpis.paidOrders} hint="Verified revenue" icon={<CheckCircleRoundedIcon fontSize="small" />} tone="success" />
      </div>

      <div className={styles.chartGrid}>
        <div className={ui.panel}>
          <div className={ui.panelHeader}>
            <div>
              <h2 className={ui.panelTitle}>Revenue Analytics</h2>
              <p className={ui.panelSub}>Verified paid order revenue over time</p>
            </div>
            <div className={styles.rangeSwitch}>
              <button
                type="button"
                className={`${styles.rangeBtn} ${range === "12m" ? styles.rangeBtnActive : ""}`}
                onClick={() => setRange("12m")}
              >
                12 Months
              </button>
              <button
                type="button"
                className={`${styles.rangeBtn} ${range === "30d" ? styles.rangeBtnActive : ""}`}
                onClick={() => setRange("30d")}
              >
                30 Days
              </button>
            </div>
          </div>
          <RevenueLineChart data={data.revenueSeries} />
        </div>

        <div className={ui.panel}>
          <div className={ui.panelHeader}>
            <div>
              <h2 className={ui.panelTitle}>Order Status</h2>
              <p className={ui.panelSub}>Distribution across all orders</p>
            </div>
          </div>
          <OrderStatusDonut stats={data.orderStatusStats} />
        </div>
      </div>

      <div className={styles.chartGrid}>
        <div className={ui.panel}>
          <div className={ui.panelHeader}>
            <div>
              <h2 className={ui.panelTitle}>Sales Performance</h2>
              <p className={ui.panelSub}>Order volume trend</p>
            </div>
          </div>
          <OrdersBarChart data={data.revenueSeries} />
        </div>

        <div className={ui.panel}>
          <div className={ui.panelHeader}>
            <h2 className={ui.panelTitle}>Popular Products</h2>
            <button type="button" className={ui.btnSmall} onClick={() => onNavigate("products")}>
              View All
            </button>
          </div>
          <ul className={styles.rankList}>
            {data.popularProducts.length === 0 ? (
              <li className={styles.emptyLine}>No product sales recorded yet.</li>
            ) : (
              data.popularProducts.map((p) => (
                <li key={p.id} className={styles.rankItem}>
                  <div>
                    <span className={ui.cellPrimary}>{p.title}</span>
                    <span className={ui.cellMuted}>{p.salesCount} sales · ★ {p.ratingAvg.toFixed(1)}</span>
                  </div>
                  <strong className={styles.amount}>{formatPrice(p.revenueEstimate)}</strong>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <div className={styles.chartGridEqual}>
        <div className={ui.panel}>
          <div className={ui.panelHeader}>
            <h2 className={ui.panelTitle}>Recent Orders</h2>
            <button type="button" className={ui.btnSmall} onClick={() => onNavigate("orders")}>
              Manage Orders
            </button>
          </div>
          <div className={ui.tableScroll}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={styles.emptyLine}>No orders yet.</td>
                  </tr>
                ) : (
                  data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <span className={ui.cellPrimary}>{o.orderNumber}</span>
                        <span className={ui.cellMuted}>{formatDate(o.createdAt)}</span>
                      </td>
                      <td>
                        <span className={ui.cellPrimary}>{o.billingName}</span>
                        <span className={ui.cellMuted}>{o.billingEmail}</span>
                      </td>
                      <td><strong>{formatPrice(o.totalAmount)}</strong></td>
                      <td><StatusBadge label={o.status} tone={getStatusTone(o.status)} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className={styles.stackCol}>
          <div className={ui.panel}>
            <div className={ui.panelHeader}>
              <h2 className={ui.panelTitle}>Popular Games</h2>
              <button type="button" className={ui.btnSmall} onClick={() => onNavigate("games")}>
                Manage Games
              </button>
            </div>
            <ul className={styles.rankList}>
              {data.popularGames.length === 0 ? (
                <li className={styles.emptyLine}>No games registered in DB yet.</li>
              ) : (
                data.popularGames.map((g) => (
                  <li key={g.id} className={styles.rankItem}>
                    <div>
                      <span className={ui.cellPrimary}>{g.title}</span>
                      <span className={ui.cellMuted}>{g.category}</span>
                    </div>
                    <strong className={styles.amount}>{g.playCount} plays</strong>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className={ui.panel}>
            <div className={ui.panelHeader}>
              <h2 className={ui.panelTitle}>Recent Customers</h2>
              <button type="button" className={ui.btnSmall} onClick={() => onNavigate("customers")}>
                View All
              </button>
            </div>
            <ul className={styles.rankList}>
              {data.recentCustomers.length === 0 ? (
                <li className={styles.emptyLine}>No customers registered yet.</li>
              ) : (
                data.recentCustomers.map((c) => (
                  <li key={c.id} className={styles.rankItem}>
                    <div>
                      <span className={ui.cellPrimary}>{c.name}</span>
                      <span className={ui.cellMuted}>{c.email}</span>
                    </div>
                    <span className={ui.cellMuted}>{c.ordersCount} orders</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
