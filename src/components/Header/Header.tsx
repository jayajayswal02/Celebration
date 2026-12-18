"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import SearchIcon from "@mui/icons-material/Search";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import { useStore } from "@/components/common/StoreProvider";
import styles from "./Header.module.css";

interface NavDropdownItem {
  label: string;
  href: string;
  description?: string;
}

interface NavItem {
  label: string;
  href: string;
  children?: NavDropdownItem[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Explore Celebrations",
    href: "/explore",
    children: [
      { label: "All Celebrations", href: "/explore", description: "Browse the entire marketplace" },
      { label: "Wedding", href: "/explore?occasion=wedding", description: "Websites, invites & registries" },
      { label: "Birthday", href: "/explore?occasion=birthday", description: "Wish walls & party hubs" },
      { label: "Anniversary", href: "/explore?occasion=anniversary", description: "Golden memory timelines" },
      { label: "Valentine's & Rose Day", href: "/explore?occasion=valentines-day", description: "Romantic digital gifts" },
      { label: "Baby Shower & Graduation", href: "/explore?occasion=baby-shower", description: "Milestone keepsakes" },
    ],
  },
  {
    label: "Celebration Websites",
    href: "/explore?category=celebration-websites",
    children: [
      { label: "Wedding Website", href: "/explore?category=celebration-websites&occasion=wedding" },
      { label: "Birthday Website", href: "/explore?category=celebration-websites&occasion=birthday" },
      { label: "Anniversary Website", href: "/explore?category=celebration-websites&occasion=anniversary" },
      { label: "Engagement Website", href: "/explore?category=celebration-websites&occasion=engagement" },
      { label: "Baby Shower Website", href: "/explore?category=celebration-websites&occasion=baby-shower" },
    ],
  },
  {
    label: "Digital Invitations",
    href: "/explore?category=digital-invitations",
    children: [
      { label: "Wedding Invitations", href: "/explore?category=digital-invitations&occasion=wedding" },
      { label: "Birthday Invitations", href: "/explore?category=digital-invitations&occasion=birthday" },
      { label: "Save the Date", href: "/explore?category=digital-invitations&search=save" },
      { label: "Thank You Cards", href: "/explore?category=digital-invitations&search=thank" },
    ],
  },
  {
    label: "Digital Gifts",
    href: "/explore?category=digital-gifts",
    children: [
      { label: "Valentine's Day", href: "/explore?category=digital-gifts&occasion=valentines-day" },
      { label: "Rose Day", href: "/explore?category=digital-gifts&occasion=rose-day" },
      { label: "Promise & Propose Day", href: "/explore?category=digital-gifts&occasion=promise-day" },
      { label: "Festivals & Couple Surprises", href: "/explore?category=digital-gifts" },
    ],
  },
  {
    label: "Interactive Experiences",
    href: "/explore?category=interactive-experiences",
    children: [
      { label: "Couple Quizzes", href: "/explore?category=interactive-experiences&search=quiz" },
      { label: "Digital Guestbooks", href: "/explore?category=interactive-experiences&search=guestbook" },
      { label: "Photo & Video Galleries", href: "/explore?category=interactive-experiences" },
      { label: "Live Demo Celebration", href: "/celebrate/aarav-ananya-wedding" },
    ],
  },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About Us", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cartCount, wishlistCount } = useStore();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      router.push("/explore");
    } else {
      router.push(`/explore?search=${encodeURIComponent(trimmed)}`);
    }
    setSearchOpen(false);
  }

  return (
    <header ref={headerRef} className={styles.header}>
      <div className={`ct-container ${styles.inner}`}>
        <div className={styles.leftGroup}>
          <Link href="/" className={styles.logo} aria-label="Celebration Treasure Home">
            <span className={styles.logoIcon}>
              <Image
                src="/images/brand/celebration-treasure-logo.png"
                alt="Celebration Treasure logo"
                width={50}
                height={50}
                priority
                className={styles.logoImage}
              />
            </span>
            <span className={styles.logoText}>
              <span className={styles.logoTop}>Celebration</span>
              <span className={styles.logoBottom}>Treasure</span>
            </span>
          </Link>
          <span className={styles.brandDivider} aria-hidden="true" />
        </div>

        <nav className={styles.desktopNav} aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const baseHref = item.href.split("?")[0] || "/";
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/explore"
                ? pathname === "/explore"
                : !item.href.includes("#") &&
                  !item.href.includes("?") &&
                  pathname.startsWith(baseHref);
            const isOpen = openDropdown === item.label;

            return (
              <div
                key={item.label}
                className={styles.navItemWrap}
                onMouseEnter={() => item.children && setOpenDropdown(item.label)}
                onMouseLeave={() => item.children && setOpenDropdown(null)}
              >
                <Link
                  href={item.href}
                  className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                >
                  <span>{item.label}</span>
                  {item.children && (
                    <KeyboardArrowDownIcon className={styles.chevronIcon} />
                  )}
                </Link>

                <AnimatePresence>
                  {item.children && isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                      className={styles.dropdown}
                    >
                      {item.children.map((child) => (
                        <Link
                          key={child.href + child.label}
                          href={child.href}
                          className={styles.dropdownLink}
                        >
                          <span className={styles.dropdownTitle}>{child.label}</span>
                          {child.description && (
                            <span className={styles.dropdownDesc}>{child.description}</span>
                          )}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Search celebrations"
            onClick={() => setSearchOpen((prev) => !prev)}
          >
            <SearchIcon fontSize="small" />
          </button>

          <Link
            href={user ? "/dashboard?tab=wishlist" : "/wishlist"}
            className={styles.iconBtn}
            aria-label={`Wishlist (${wishlistCount} items)`}
          >
            <FavoriteBorderIcon fontSize="small" />
            <span className={styles.badge}>{wishlistCount}</span>
          </Link>

          <Link
            href={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login"}
            className={styles.iconBtn}
            aria-label={user ? `Account (${user.name})` : "Sign in"}
            title={user ? `${user.name} (${user.role})` : "Sign in"}
          >
            <PersonOutlineIcon fontSize="small" />
          </Link>

          <Link
            href="/cart"
            className={styles.iconBtn}
            aria-label={`Shopping cart (${cartCount} items)`}
          >
            <ShoppingCartOutlinedIcon fontSize="small" />
            <span className={styles.badge}>{cartCount}</span>
          </Link>

          <button
            type="button"
            className={styles.mobileMenuBtn}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={styles.searchBarDrawer}
          >
            <form onSubmit={handleSearchSubmit} className={`ct-container ${styles.searchForm}`}>
              <SearchIcon className={styles.searchDrawerIcon} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wedding websites, birthday invites, rose day gifts..."
                className={styles.searchInput}
                autoFocus
              />
              <button type="submit" className={styles.searchSubmitBtn}>
                Search
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={styles.mobileDrawer}
          >
            <div className={styles.mobileNavList}>
              {NAV_ITEMS.map((item) => (
                <div key={item.label} className={styles.mobileGroup}>
                  <Link href={item.href} className={styles.mobileMainLink}>
                    {item.label}
                  </Link>
                  {item.children && (
                    <div className={styles.mobileSubList}>
                      {item.children.map((sub) => (
                        <Link key={sub.href + sub.label} href={sub.href} className={styles.mobileSubLink}>
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className={styles.mobileAuthRow}>
                {user ? (
                  <>
                    <Link href="/dashboard" className={styles.mobileAuthBtn}>
                      My Dashboard
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link href="/admin" className={styles.mobileAuthBtnAlt}>
                        Admin Panel
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link href="/login" className={styles.mobileAuthBtn}>
                      Sign In
                    </Link>
                    <Link href="/register" className={styles.mobileAuthBtnAlt}>
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
