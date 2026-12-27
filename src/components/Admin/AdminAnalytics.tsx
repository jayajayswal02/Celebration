"use client";

import React, { useCallback, useEffect, useState } from "react";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import type { OverviewData } from "@/lib/admin/types";
import { OrdersBarChart, OrderStatusDonut, RevenueLineChart } from "./AdminCharts";
import { ErrorBanner, LoadingState } from "./AdminUI";
import ui from "./AdminUI.module.css";
import styles from "./AdminAnalytics.module.css";

interface Props {
  isFullAdmin: boolean;
}

export function AdminAnalytics({ isFullAdmin }: Props) {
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
      if (!res.ok) throw new Error(json.error ?? "Failed to load reports");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState label="Generating analytics reports..." />;
  if (error) return <ErrorBanner message={error} onRetry={() => void load()} />;
  if (!data) return null;

  return (
    <div className={styles.wrap}>
      <div className={ui.panel}>
        <div className={ui.panelHeader}>
          <div>
            <h2 className={ui.panelTitle}>Analytics &amp; Exportable Reports</h2>
            <p className={ui.panelSub}>Download formula-safe CSV reports and inspect sales velocity.</p>
          </div>
          {isFullAdmin && (
            <div className={ui.rowActions}>
              <a href="/api/admin/analytics/export?type=orders" className={ui.btnSecondary}>
                <DownloadRoundedIcon fontSize="small" />
                Orders CSV
              </a>
              <a href="/api/admin/analytics/export?type=customers" className={ui.btnSecondary}>
                <DownloadRoundedIcon fontSize="small" />
                Customers CSV
              </a>
              <a href="/api/admin/analytics/export?type=products" className={ui.btnSecondary}>
                <DownloadRoundedIcon fontSize="small" />
                Products CSV
              </a>
            </div>
          )}
        </div>

        <div className={styles.switchRow}>
          <button
            type="button"
            className={`${ui.subTab} ${range === "12m" ? ui.subTabActive : ""}`}
            onClick={() => setRange("12m")}
          >
            Last 12 Months
          </button>
          <button
            type="button"
            className={`${ui.subTab} ${range === "30d" ? ui.subTabActive : ""}`}
            onClick={() => setRange("30d")}
          >
            Last 30 Days
          </button>
        </div>

        <RevenueLineChart data={data.revenueSeries} />
      </div>

      <div className={styles.twoCol}>
        <div className={ui.panel}>
          <h3 className={ui.panelTitle}>Order Volume</h3>
          <OrdersBarChart data={data.revenueSeries} />
        </div>
        <div className={ui.panel}>
          <h3 className={ui.panelTitle}>Order Status Breakdown</h3>
          <OrderStatusDonut stats={data.orderStatusStats} />
        </div>
      </div>
    </div>
  );
}
