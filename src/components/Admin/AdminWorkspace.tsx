"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import LanguageRoundedIcon from "@mui/icons-material/LanguageRounded";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import CardGiftcardRoundedIcon from "@mui/icons-material/CardGiftcardRounded";
import ConfirmationNumberRoundedIcon from "@mui/icons-material/ConfirmationNumberRounded";
import SportsEsportsRoundedIcon from "@mui/icons-material/SportsEsportsRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import RequestQuoteRoundedIcon from "@mui/icons-material/RequestQuoteRounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import BusinessCenterRoundedIcon from "@mui/icons-material/BusinessCenterRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import MenuOpenRoundedIcon from "@mui/icons-material/MenuOpenRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { ADMIN_NAV_ITEMS, type AdminSectionId } from "@/lib/admin/types";
import type { AuthUserDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "./AdminUI";
import { AdminOverview } from "./AdminOverview";
import { AdminProducts } from "./AdminProducts";
import { AdminCategories } from "./AdminCategories";
import { AdminCelebrations } from "./AdminCelebrations";
import { AdminGiftCards } from "./AdminGiftCards";
import { AdminGames } from "./AdminGames";
import { AdminOrdersPayments } from "./AdminOrdersPayments";
import { AdminCustomers } from "./AdminCustomers";
import { AdminEnquiries } from "./AdminEnquiries";
import { AdminCoupons } from "./AdminCoupons";
import { AdminReviews } from "./AdminReviews";
import { AdminCms } from "./AdminCms";
import { AdminEvents } from "./AdminEvents";
import { AdminAnalytics } from "./AdminAnalytics";
import { AdminStaff } from "./AdminStaff";
import { AdminSettings } from "./AdminSettings";
import styles from "./AdminWorkspace.module.css";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const SECTION_ICONS: Record<AdminSectionId, React.ReactNode> = {
  dashboard: <DashboardRoundedIcon fontSize="small" />,
  products: <Inventory2RoundedIcon fontSize="small" />,
  categories: <CategoryRoundedIcon fontSize="small" />,
  "celebration-websites": <LanguageRoundedIcon fontSize="small" />,
  "digital-invitations": <MailOutlineRoundedIcon fontSize="small" />,
  "digital-gifts": <CardGiftcardRoundedIcon fontSize="small" />,
  "gift-cards": <ConfirmationNumberRoundedIcon fontSize="small" />,
  games: <SportsEsportsRoundedIcon fontSize="small" />,
  orders: <ShoppingBagRoundedIcon fontSize="small" />,
  payments: <PaymentsRoundedIcon fontSize="small" />,
  customers: <PeopleRoundedIcon fontSize="small" />,
  enquiries: <RequestQuoteRoundedIcon fontSize="small" />,
  coupons: <LocalOfferRoundedIcon fontSize="small" />,
  reviews: <RateReviewRoundedIcon fontSize="small" />,
  cms: <ArticleRoundedIcon fontSize="small" />,
  "corporate-events": <BusinessCenterRoundedIcon fontSize="small" />,
  "college-events": <SchoolRoundedIcon fontSize="small" />,
  analytics: <AssessmentRoundedIcon fontSize="small" />,
  staff: <AdminPanelSettingsRoundedIcon fontSize="small" />,
  settings: <SettingsRoundedIcon fontSize="small" />,
};

const GROUPS = ["Overview", "Catalog", "Operations", "Content & Events", "System"] as const;

export function AdminWorkspace({ admin }: { admin: AuthUserDTO }) {
  const router = useRouter();
  const isFullAdmin = admin.role === "ADMIN";
  const [section, setSection] = useState<AdminSectionId>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [globalQuery, setGlobalQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [toast, setToast] = useState<{ msg: string; tone: "success" | "error" } | null>(null);
  const topbarRef = useRef<HTMLElement>(null);

  const notify = useCallback((msg: string, tone: "success" | "error" = "success") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications");
      if (!res.ok) return;
      const json = (await res.json()) as { items?: NotificationRow[]; unreadCount?: number };
      setNotifications(json.items ?? []);
      setUnreadCount(json.unreadCount ?? 0);
    } catch {
      // Ignore notification fetch failure during initial DB setup
    }
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const searchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    return ADMIN_NAV_ITEMS.filter((it) => it.label.toLowerCase().includes(q)).slice(0, 6);
  }, [globalQuery]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  async function markAllRead() {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  function selectSection(next: AdminSectionId) {
    setSection(next);
    setMobileMenuOpen(false);
    setGlobalQuery("");
  }

  const activeNav = ADMIN_NAV_ITEMS.find((i) => i.id === section) ?? ADMIN_NAV_ITEMS[0];

  return (
    <div className={styles.shell}>
      {mobileMenuOpen && (
        <div
          className={styles.mobileBackdrop}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ""} ${
          mobileMenuOpen ? styles.sidebarMobileOpen : ""
        }`}
        aria-label="Admin Navigation"
      >
        <div className={styles.sidebarBrand}>
          <Link href="/" className={styles.brandLink} title="Return to storefront">
            <Image
              src="/images/brand/celebration-treasure-logo.png"
              alt="Celebration Treasure"
              width={36}
              height={36}
              className={styles.brandLogo}
            />
            {!collapsed && (
              <div className={styles.brandText}>
                <strong>Celebration Treasure</strong>
                <span>Admin Control</span>
              </div>
            )}
          </Link>
          <button
            type="button"
            className={styles.mobileCloseBtn}
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
          >
            <CloseRoundedIcon fontSize="small" />
          </button>
        </div>

        <nav className={styles.navScroll}>
          {GROUPS.map((group) => {
            const items = ADMIN_NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group} className={styles.navGroup}>
                {!collapsed && <span className={styles.groupLabel}>{group}</span>}
                {items.map((item) => {
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectSection(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                    >
                      <span className={styles.navIcon}>{SECTION_ICONS[item.id]}</span>
                      {!collapsed && <span className={styles.navLabel}>{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className={styles.sidebarFoot}>
          <Link href="/" className={styles.storefrontLink} title="Open Public Website">
            <OpenInNewRoundedIcon fontSize="small" />
            {!collapsed && <span>View Storefront</span>}
          </Link>
          <button
            type="button"
            className={styles.sidebarLogoutBtn}
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            title="Logout"
          >
            <LogoutRoundedIcon fontSize="small" />
            {!collapsed && <span>{loggingOut ? "Signing out..." : "Logout"}</span>}
          </button>
        </div>
      </aside>

      <div className={styles.mainCol}>
        <header ref={topbarRef} className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.collapseBtn}`}
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <MenuRoundedIcon /> : <MenuOpenRoundedIcon />}
            </button>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
            >
              <MenuRoundedIcon />
            </button>
            <div className={styles.pageHeading}>
              <h1 className={styles.pageTitle}>{activeNav.label}</h1>
              <span className={styles.pageGroup}>{activeNav.group}</span>
            </div>
          </div>

          <div className={styles.topbarRight}>
            <div className={styles.globalSearch}>
              <SearchRoundedIcon fontSize="small" className={styles.searchIcon} />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Jump to module..."
                className={styles.searchInput}
              />
              {searchMatches.length > 0 && (
                <div className={styles.searchDropdown}>
                  {searchMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={styles.searchItem}
                      onClick={() => selectSection(m.id)}
                    >
                      {SECTION_ICONS[m.id]}
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.popoverWrap}>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  setProfileOpen(false);
                  if (next) void loadNotifications();
                }}
                aria-label="Notifications"
              >
                <NotificationsRoundedIcon fontSize="small" />
                {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
              </button>
              {notifOpen && (
                <div className={styles.popover}>
                  <div className={styles.popoverHead}>
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button type="button" className={styles.markReadBtn} onClick={() => void markAllRead()}>
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className={styles.emptyNotif}>No notifications yet.</p>
                  ) : (
                    <ul className={styles.notifList}>
                      {notifications.map((n) => (
                        <li key={n.id} className={`${styles.notifItem} ${!n.isRead ? styles.notifUnread : ""}`}>
                          <strong>{n.title}</strong>
                          <p>{n.message}</p>
                          <span>{formatDate(n.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className={styles.popoverWrap}>
              <button
                type="button"
                className={styles.profileBtn}
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
              >
                <span className={styles.avatarCircle}>
                  {admin.name.slice(0, 1).toUpperCase()}
                </span>
                <span className={styles.profileMeta}>
                  <strong>{admin.name}</strong>
                  <span>{admin.role}</span>
                </span>
              </button>
              {profileOpen && (
                <div className={styles.popover}>
                  <div className={styles.profileSummary}>
                    <strong>{admin.name}</strong>
                    <span>{admin.email}</span>
                    <StatusBadge label={admin.role} tone="info" />
                  </div>
                  <button
                    type="button"
                    className={styles.logoutBtn}
                    onClick={() => void handleLogout()}
                    disabled={loggingOut}
                  >
                    <LogoutRoundedIcon fontSize="small" />
                    <span>{loggingOut ? "Signing out..." : "Logout"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className={styles.content}>
          {section === "dashboard" && (
            <AdminOverview onNavigate={selectSection} onUnreadCount={setUnreadCount} />
          )}
          {section === "products" && <AdminProducts isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "categories" && <AdminCategories isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "celebration-websites" && (
            <AdminCelebrations
              templateType="WEBSITE"
              title="Celebration Websites"
              subtitle="Manage wedding, birthday, anniversary, and engagement website templates & published sites."
              isFullAdmin={isFullAdmin}
              notify={notify}
            />
          )}
          {section === "digital-invitations" && (
            <AdminCelebrations
              templateType="INVITATION"
              title="Digital Invitations"
              subtitle="Manage invitation templates, themes, customization fields & live invites."
              isFullAdmin={isFullAdmin}
              notify={notify}
            />
          )}
          {section === "digital-gifts" && (
            <AdminCelebrations
              templateType="GIFT"
              title="Digital Gifts"
              subtitle="Manage romantic eCards, surprise gifts, themes & published gift experiences."
              isFullAdmin={isFullAdmin}
              notify={notify}
            />
          )}
          {section === "gift-cards" && <AdminGiftCards isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "games" && <AdminGames isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "orders" && (
            <AdminOrdersPayments mode="orders" isFullAdmin={isFullAdmin} notify={notify} />
          )}
          {section === "payments" && (
            <AdminOrdersPayments mode="payments" isFullAdmin={isFullAdmin} notify={notify} />
          )}
          {section === "customers" && <AdminCustomers isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "enquiries" && <AdminEnquiries isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "coupons" && <AdminCoupons isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "reviews" && <AdminReviews isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "cms" && <AdminCms isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "corporate-events" && (
            <AdminEvents eventType="CORPORATE" isFullAdmin={isFullAdmin} notify={notify} />
          )}
          {section === "college-events" && (
            <AdminEvents eventType="COLLEGE" isFullAdmin={isFullAdmin} notify={notify} />
          )}
          {section === "analytics" && <AdminAnalytics isFullAdmin={isFullAdmin} />}
          {section === "staff" && <AdminStaff isFullAdmin={isFullAdmin} notify={notify} />}
          {section === "settings" && <AdminSettings isFullAdmin={isFullAdmin} notify={notify} />}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`${styles.toast} ${toast.tone === "error" ? styles.toastError : styles.toastSuccess}`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
