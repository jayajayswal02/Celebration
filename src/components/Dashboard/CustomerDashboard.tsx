"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CelebrationOutlinedIcon from "@mui/icons-material/CelebrationOutlined";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { useStore } from "@/components/common/StoreProvider";
import { ProductCard } from "@/components/common/ProductCard";
import { formatDate, formatPrice } from "@/lib/format";
import type { AuthUserDTO, ProductCardDTO } from "@/types";
import styles from "./CustomerDashboard.module.css";

export interface DashboardOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: Array<{ id: string; productTitle: string; quantity: number }>;
}

export interface DashboardCelebration {
  id: string;
  uniqueSlug: string;
  title: string;
  occasionType: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "FLAGGED";
  viewCount: number;
  wishCount: number;
  rsvpCount: number;
  mediaCount: number;
}

export interface DashboardReview {
  id: string;
  productTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface DashboardNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface Props {
  user: AuthUserDTO;
  orders: DashboardOrder[];
  celebrations: DashboardCelebration[];
  reviews: DashboardReview[];
  notifications: DashboardNotification[];
  catalogProducts: ProductCardDTO[];
  initialTab?: string;
}

type TabKey =
  | "overview"
  | "orders"
  | "celebrations"
  | "wishlist"
  | "reviews"
  | "notifications"
  | "settings";

export function CustomerDashboard({
  user,
  orders,
  celebrations: initialCelebrations,
  reviews,
  notifications,
  catalogProducts,
  initialTab = "overview",
}: Props) {
  const router = useRouter();
  const { wishlistIds, setUser, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<TabKey>(
    (["overview", "orders", "celebrations", "wishlist", "reviews", "notifications", "settings"].includes(
      initialTab
    )
      ? initialTab
      : "overview") as TabKey
  );

  useEffect(() => {
    if (
      ["overview", "orders", "celebrations", "wishlist", "reviews", "notifications", "settings"].includes(
        initialTab
      )
    ) {
      setActiveTab(initialTab as TabKey);
    }
  }, [initialTab]);
  const [celebrations, setCelebrations] = useState(initialCelebrations);
  const [nameInput, setNameInput] = useState(user.name);
  const [phoneInput, setPhoneInput] = useState(user.phone ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const wishlistedProducts = catalogProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("Signed out safely.", "info");
    router.push("/");
    router.refresh();
  }

  async function handleTogglePublish(c: DashboardCelebration) {
    const nextStatus = c.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/celebrations/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: c.title,
        themeKey: "royal-lavender",
        status: nextStatus,
        customData: {},
      }),
    });
    if (res.ok) {
      setCelebrations((prev) =>
        prev.map((item) =>
          item.id === c.id ? { ...item, status: nextStatus } : item
        )
      );
      showToast(
        nextStatus === "PUBLISHED"
          ? "Celebration published live!"
          : "Celebration moved back to draft."
      );
    } else {
      showToast("Unable to update publication status.", "error");
    }
  }

  function handleCopyShareLink(slug: string) {
    const url = `${window.location.origin}/celebrate/${slug}`;
    navigator.clipboard.writeText(url).catch(() => {});
    showToast("Shareable celebration link copied!");
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameInput, phone: phoneInput }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        showToast("Profile updated successfully!");
      } else {
        showToast(data.error ?? "Unable to update profile.", "error");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: "overview", label: "Overview", icon: <DashboardOutlinedIcon fontSize="small" /> },
    { key: "celebrations", label: "My Celebrations", icon: <CelebrationOutlinedIcon fontSize="small" /> },
    { key: "orders", label: "My Orders", icon: <ReceiptLongOutlinedIcon fontSize="small" /> },
    { key: "wishlist", label: "Wishlist", icon: <FavoriteBorderIcon fontSize="small" /> },
    { key: "reviews", label: "My Reviews", icon: <RateReviewOutlinedIcon fontSize="small" /> },
    { key: "notifications", label: "Notifications", icon: <NotificationsNoneIcon fontSize="small" /> },
    { key: "settings", label: "Profile Settings", icon: <SettingsOutlinedIcon fontSize="small" /> },
  ];

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <div className={styles.headerBanner}>
        <div>
          <span className={styles.eyebrow}>Customer Dashboard</span>
          <h1 className={styles.title}>Hello, {user.name}</h1>
          <p className={styles.subtitle}>
            Manage your purchased celebrations, customize experiences, and track guest RSVPs.
          </p>
        </div>

        <div className={styles.headerActions}>
          {user.role === "ADMIN" && (
            <Link href="/admin" className={styles.adminBtn}>
              Open Admin Console
            </Link>
          )}
          <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
            <LogoutIcon fontSize="small" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`${styles.navBtn} ${
                activeTab === item.key ? styles.navActive : ""
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        <div className={styles.mainPanel}>
          {activeTab === "overview" && (
            <div className={styles.overviewBlock}>
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>My Celebrations</span>
                  <strong className={styles.statValue}>{celebrations.length}</strong>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Orders Placed</span>
                  <strong className={styles.statValue}>{orders.length}</strong>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Saved Wishlist</span>
                  <strong className={styles.statValue}>{wishlistedProducts.length}</strong>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Guest Wishes</span>
                  <strong className={styles.statValue}>
                    {celebrations.reduce((acc, c) => acc + c.wishCount, 0)}
                  </strong>
                </div>
              </div>

              <div className={styles.panelCard}>
                <h2>Quick Actions</h2>
                <div className={styles.quickRow}>
                  <Link href="/explore" className={styles.primaryBtn}>
                    Explore New Celebrations
                  </Link>
                  <Link
                    href="/celebrate/aarav-ananya-wedding"
                    className={styles.secondaryBtn}
                  >
                    View Sample Celebration
                  </Link>
                </div>
              </div>
            </div>
          )}

          {activeTab === "celebrations" && (
            <div className={styles.panelCard}>
              <div className={styles.panelHeader}>
                <h2>My Digital Celebrations</h2>
                <Link href="/explore" className={styles.secondaryBtn}>
                  + Buy New Experience
                </Link>
              </div>
              {celebrations.length === 0 ? (
                <p className={styles.emptyText}>
                  No purchased celebrations yet. Once you complete checkout, your customizable celebrations appear right here!
                </p>
              ) : (
                <div className={styles.celebList}>
                  {celebrations.map((c) => (
                    <article key={c.id} className={styles.celebCard}>
                      <div>
                        <span className={styles.statusBadge}>{c.status}</span>
                        <h3 className={styles.celebTitle}>{c.title}</h3>
                        <p className={styles.celebMeta}>
                          {c.occasionType} · {c.viewCount} views · {c.wishCount} wishes · {c.rsvpCount} RSVPs
                        </p>
                      </div>
                      <div className={styles.celebActions}>
                        <Link
                          href={`/dashboard/celebrations/${c.id}`}
                          className={styles.primaryBtnSm}
                        >
                          Customize
                        </Link>
                        <Link
                          href={`/celebrate/${c.uniqueSlug}`}
                          className={styles.secondaryBtnSm}
                        >
                          Preview
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(c)}
                          className={styles.secondaryBtnSm}
                        >
                          {c.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyShareLink(c.uniqueSlug)}
                          className={styles.secondaryBtnSm}
                          title="Copy share link"
                        >
                          <ContentCopyIcon fontSize="small" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "orders" && (
            <div className={styles.panelCard}>
              <h2>My Order History</h2>
              {orders.length === 0 ? (
                <p className={styles.emptyText}>You haven&apos;t placed any orders yet.</p>
              ) : (
                <div className={styles.listStack}>
                  {orders.map((order) => (
                    <div key={order.id} className={styles.orderRow}>
                      <div>
                        <strong>{order.orderNumber}</strong>
                        <p className={styles.celebMeta}>
                          {formatDate(order.createdAt)} ·{" "}
                          {order.items
                            .map((i) => `${i.productTitle} (×${i.quantity})`)
                            .join(", ")}
                        </p>
                      </div>
                      <div className={styles.orderRight}>
                        <span className={styles.statusBadge}>{order.status}</span>
                        <strong>{formatPrice(order.totalAmount)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "wishlist" && (
            <div className={styles.panelCard}>
              <h2>Saved Wishlist ({wishlistedProducts.length})</h2>
              {wishlistedProducts.length === 0 ? (
                <p className={styles.emptyText}>
                  Tap the heart icon on any celebration product to save it here.
                </p>
              ) : (
                <div className={styles.wishGrid}>
                  {wishlistedProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className={styles.panelCard}>
              <h2>My Product Reviews</h2>
              {reviews.length === 0 ? (
                <p className={styles.emptyText}>You haven&apos;t written any reviews yet.</p>
              ) : (
                <div className={styles.listStack}>
                  {reviews.map((rev) => (
                    <div key={rev.id} className={styles.orderRow}>
                      <div>
                        <strong>{rev.productTitle}</strong>
                        <p className={styles.celebMeta}>{rev.comment}</p>
                      </div>
                      <span>{"★".repeat(rev.rating)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "notifications" && (
            <div className={styles.panelCard}>
              <h2>Notifications</h2>
              {notifications.length === 0 ? (
                <p className={styles.emptyText}>You are all caught up!</p>
              ) : (
                <div className={styles.listStack}>
                  {notifications.map((n) => (
                    <div key={n.id} className={styles.orderRow}>
                      <div>
                        <strong>{n.title}</strong>
                        <p className={styles.celebMeta}>{n.message}</p>
                      </div>
                      <span className={styles.celebMeta}>{formatDate(n.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <div className={styles.panelCard}>
              <h2>Profile Settings</h2>
              <form onSubmit={handleSaveProfile} className={styles.settingsForm}>
                <label className={styles.fieldLabel}>
                  Full Name
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className={styles.input}
                  />
                </label>
                <label className={styles.fieldLabel}>
                  Email Address
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className={styles.input}
                  />
                </label>
                <label className={styles.fieldLabel}>
                  Phone Number
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className={styles.input}
                  />
                </label>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className={styles.primaryBtn}
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
