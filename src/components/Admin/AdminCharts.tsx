"use client";

import React, { useState } from "react";
import { formatPrice } from "@/lib/format";
import styles from "./AdminCharts.module.css";

interface SeriesPoint {
  label: string;
  revenue: number;
  orders: number;
}

export function RevenueLineChart({ data }: { data: SeriesPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return <p className={styles.emptyChart}>No revenue data recorded yet for this timeframe.</p>;
  }

  const width = 680;
  const height = 220;
  const padX = 44;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const maxVal = Math.max(1000, ...data.map((d) => d.revenue));
  const points = data.map((d, i) => {
    const x = padX + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const y = padY + plotH - (d.revenue / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${(
    padY + plotH
  ).toFixed(1)} L${points[0].x.toFixed(1)},${(padY + plotH).toFixed(1)} Z`;

  const active = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className={styles.chartWrap}>
      {active && (
        <div className={styles.tooltip}>
          <strong>{active.label}</strong>
          <span>{formatPrice(active.revenue)} · {active.orders} orders</span>
        </div>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className={styles.svg} role="img" aria-label="Revenue trend chart">
        <defs>
          <linearGradient id="ctRevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary-soft)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--color-primary-soft)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className={styles.gridLine}
              />
              <text x={padX - 8} y={y + 4} textAnchor="end" className={styles.axisText}>
                {Math.round((maxVal * t) / 1000)}k
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#ctRevFill)" />
        <path d={linePath} fill="none" stroke="var(--color-primary)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p, i) => (
          <g
            key={p.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className={styles.pointGroup}
          >
            <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 5.5 : 3.5}
              fill="var(--color-surface)"
              stroke="var(--color-magenta)"
              strokeWidth="2.5"
            />
            {(data.length <= 12 || i % Math.ceil(data.length / 8) === 0) && (
              <text x={p.x} y={height - 6} textAnchor="middle" className={styles.axisText}>
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function OrdersBarChart({ data }: { data: SeriesPoint[] }) {
  if (data.length === 0 || data.every((point) => point.orders === 0)) {
    return <p className={styles.emptyChart}>No order volume data yet.</p>;
  }

  const recent = data.slice(-12);
  const maxOrders = Math.max(4, ...recent.map((d) => d.orders));
  const width = 960;
  const height = 280;
  const padX = 32;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / recent.length;
  const barW = Math.min(34, slotW * 0.62);

  return (
    <div className={styles.ordersChartWrap}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={styles.ordersSvg}
        role="img"
        aria-label="Orders volume bar chart"
      >
        <defs>
          <linearGradient id="ctBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-magenta)" />
            <stop offset="100%" stopColor="var(--color-primary)" />
          </linearGradient>
        </defs>
        {recent.map((d, i) => {
          const barH = Math.max(6, (d.orders / maxOrders) * plotH);
          const cx = padX + i * slotW + slotW / 2;
          const x = cx - barW / 2;
          const y = padTop + plotH - barH;
          return (
            <g key={d.label}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="6"
                fill="url(#ctBarGrad)"
              >
                <title>{`${d.label}: ${d.orders} orders`}</title>
              </rect>
              <text x={cx} y={y - 6} textAnchor="middle" className={styles.axisText}>
                {d.orders}
              </text>
              <text x={cx} y={height - 8} textAnchor="middle" className={styles.axisText}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const DONUT_COLORS: Record<string, string> = {
  PAID: "var(--color-success)",
  PENDING: "var(--color-warning)",
  FAILED: "var(--color-danger)",
  REFUNDED: "var(--color-info)",
  CANCELLED: "var(--color-text-muted)",
};

export function OrderStatusDonut({
  stats,
}: {
  stats: Array<{ status: string; count: number }>;
}) {
  const total = stats.reduce((s, item) => s + item.count, 0);
  if (total === 0) {
    return <p className={styles.emptyChart}>No orders recorded yet.</p>;
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className={styles.donutWrap}>
      <svg viewBox="0 0 150 150" className={styles.donutSvg} role="img" aria-label="Order status distribution">
        {stats.map((s) => {
          const slice = (s.count / total) * circumference;
          const dashArray = `${slice} ${circumference - slice}`;
          const dashOffset = -offset;
          offset += slice;
          return (
            <circle
              key={s.status}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={DONUT_COLORS[s.status] ?? "var(--color-primary-light)"}
              strokeWidth="22"
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 75 75)"
            />
          );
        })}
        <text x="75" y="72" textAnchor="middle" className={styles.donutTotal}>
          {total}
        </text>
        <text x="75" y="90" textAnchor="middle" className={styles.donutCaption}>
          Orders
        </text>
      </svg>
      <ul className={styles.legend}>
        {stats.map((s) => (
          <li key={s.status} className={styles.legendItem}>
            <span className={styles.legendLabel}>{s.status}</span>
            <strong className={styles.legendVal}>
              {s.count} ({Math.round((s.count / total) * 100)}%)
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
