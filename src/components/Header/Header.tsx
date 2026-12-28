"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  Send,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/components/common/StoreProvider";
import { useEnquiryPopup } from "@/components/Enquiry/EnquiryPopup";
import styles from "./Header.module.css";

/* ---------- Navigation data ---------- */
interface NavLink {
  label: string;
  href: string;
}
interface NavGroup {
  title?: string;
  links: NavLink[];
}
interface NavItem extends NavLink {
  groups?: NavGroup[];
}

const link = (label: string, href: string): NavLink => ({ label, href });
const explore = (params: string) => `/explore?${params}`;

const NAV_ITEMS: NavItem[] = [
  link("Home", "/"),
  {
    ...link("About", "/about"),
    groups: [
      {
        links: [
          link("About Us", "/about"),
          link("How It Works", "/#how-it-works"),
        ],
      },
    ],
  },
  {
    ...link("Occasions", "/explore"),
    groups: [
      {
        links: [
          link("All celebrations", "/explore"),
          link("Wedding", explore("occasion=wedding")),
          link("Birthday", explore("occasion=birthday")),
          link("Anniversary", explore("occasion=anniversary")),
          link("Valentine's & Rose Day", explore("occasion=valentines-day")),
          link("Baby Shower & Graduation", explore("occasion=baby-shower")),
        ],
      },
    ],
  },
  {
    ...link("Websites", explore("category=celebration-websites")),
    groups: [
      {
        links: [
          "Wedding",
          "Birthday",
          "Anniversary",
          "Engagement",
          "Baby Shower",
        ].map((name) =>
          link(
            `${name} Website`,
            explore(
              `category=celebration-websites&occasion=${name.toLowerCase().replace(" ", "-")}`,
            ),
          ),
        ),
      },
    ],
  },
  {
    ...link("Invitations & Gifts", explore("category=digital-invitations")),
    groups: [
      {
        title: "Digital invitations",
        links: [
          link(
            "Wedding Invitations",
            explore("category=digital-invitations&occasion=wedding"),
          ),
          link(
            "Birthday Invitations",
            explore("category=digital-invitations&occasion=birthday"),
          ),
          link(
            "Save the Date",
            explore("category=digital-invitations&search=save"),
          ),
          link(
            "Thank You Cards",
            explore("category=digital-invitations&search=thank"),
          ),
        ],
      },
      {
        title: "Digital gifts",
        links: [
          link(
            "Valentine's Day",
            explore("category=digital-gifts&occasion=valentines-day"),
          ),
          link("Rose Day", explore("category=digital-gifts&occasion=rose-day")),
          link(
            "Promise & Propose Day",
            explore("category=digital-gifts&occasion=promise-day"),
          ),
          link(
            "Festivals & Couple Surprises",
            explore("category=digital-gifts"),
          ),
        ],
      },
    ],
  },
  {
    ...link("Games", "/games"),
    groups: [
      {
        links: ["Couple", "Romantic", "Birthday", "Wedding"].map((name) =>
          link(`${name} Games`, `/games?category=${name.toLowerCase()}`),
        ),
      },
    ],
  },
];

/* ---------- SEO structured data ---------- */
const SITE_URL = "https://www.celebrationtreasure.com";
const SITE_NAME = "Celebration Treasure";
const LOGO = "/images/brand/celebration-treasure-logo.png";
const DESCRIPTION =
  "Celebration Treasure sells digital celebration products: wedding, birthday and anniversary websites, digital invitations, digital gifts and interactive games.";

const absolute = (path: string) => new URL(path, SITE_URL).href;

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: absolute(LOGO),
      description: DESCRIPTION,
      knowsAbout: [
        "Wedding websites",
        "Birthday websites",
        "Digital invitations",
        "Digital gifts",
        "Interactive celebration games",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/explore?search={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    ...NAV_ITEMS.map(({ label, href }, index) => ({
      "@type": "SiteNavigationElement",
      position: index + 1,
      name: label,
      url: absolute(href),
    })),
  ],
};

const json = JSON.stringify(schema).replace(/</g, "\\u003c");

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(" ");

/* ---------- Header ---------- */
export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cartCount, wishlistCount } = useStore();
  const { openPopup } = useEnquiryPopup();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  function closeAll() {
    setOpenDropdown(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }

  useEffect(closeAll, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) closeAll();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Lock page scroll while the drawer is open, and close it on desktop widths
  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia("(min-width: 1280px)");
    const onChange = () => desktop.matches && setMobileOpen(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    desktop.addEventListener("change", onChange);
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", onChange);
    };
  }, [mobileOpen]);

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const query = String(
      new FormData(e.currentTarget).get("search") ?? "",
    ).trim();
    router.push(
      query ? `/explore?search=${encodeURIComponent(query)}` : "/explore",
    );
    closeAll();
  }

  const isAdmin = user?.role === "ADMIN";
  const accountHref = user ? (isAdmin ? "/admin" : "/dashboard") : "/login";

  return (
    <header ref={headerRef} className={styles.header}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: json }}
      />

      <div className={cx("ct-container", styles.bar)}>
        <button
          type="button"
          className={cx(styles.iconBtn, styles.menuBtn)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="primary-nav"
          onClick={() => {
            setSearchOpen(false);
            setMobileOpen((open) => !open);
          }}
        >
          {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>

        <Link
          href="/"
          className={styles.logo}
          aria-label="Celebration Treasure home"
        >
          <Image
            src={LOGO}
            alt=""
            width={40}
            height={40}
            priority
            className={styles.logoImage}
          />
          <span className={styles.logoText}>Celebration Treasure</span>
        </Link>

        {mobileOpen && (
          <div
            className={styles.overlay}
            onClick={closeAll}
            aria-hidden="true"
          />
        )}

        <nav
          id="primary-nav"
          aria-label="Primary"
          className={cx(styles.nav, mobileOpen && styles.navOpen)}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) closeAll();
          }}
        >
          <div className={styles.drawerHead}>
            <span className={styles.logoText}>Celebration Treasure</span>
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Close menu"
              onClick={closeAll}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <ul className={styles.navList}>
            {NAV_ITEMS.map(({ label, href, groups }) => {
              const isOpen = openDropdown === label;
              const isActive =
                href === "/"
                  ? pathname === "/"
                  : !href.includes("?") && pathname.startsWith(href);

              return (
                <li
                  key={label}
                  className={cx(styles.navItem, isOpen && styles.itemOpen)}
                  onPointerEnter={(e) =>
                    e.pointerType === "mouse" &&
                    setOpenDropdown(groups ? label : null)
                  }
                  onPointerLeave={(e) =>
                    e.pointerType === "mouse" && setOpenDropdown(null)
                  }
                >
                  <Link
                    href={href}
                    className={cx(styles.navLink, isActive && styles.active)}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {label}
                  </Link>
                  {groups && (
                    <>
                      <button
                        type="button"
                        className={styles.chevronBtn}
                        aria-label={`${label} menu`}
                        aria-expanded={isOpen}
                        onClick={(e) => {
                          const byMouse =
                            (e.nativeEvent as PointerEvent).pointerType ===
                            "mouse";
                          setOpenDropdown((prev) =>
                            !byMouse && prev === label ? null : label,
                          );
                        }}
                      >
                        <ChevronDown aria-hidden="true" />
                      </button>

                      <div
                        className={cx(
                          styles.dropdown,
                          groups.length > 1 && styles.wide,
                        )}
                      >
                        {groups.map((group, i) => (
                          <div key={group.title ?? i}>
                            {group.title && (
                              <p className={styles.groupTitle}>{group.title}</p>
                            )}
                            <ul>
                              {group.links.map((child) => (
                                <li key={child.label}>
                                  <Link
                                    href={child.href}
                                    className={styles.dropdownLink}
                                  >
                                    {child.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </li>
              );
            })}

            <li className={styles.mobileCtas}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  closeAll();
                  openPopup();
                }}
              >
                <Send aria-hidden="true" />
                Enquire now
              </button>
              <Link href={accountHref} className={styles.outlineBtn}>
                {user ? (isAdmin ? "Admin panel" : "My dashboard") : "Sign in"}
              </Link>
              {!user && (
                <Link href="/register" className={styles.outlineBtn}>
                  Create account
                </Link>
              )}
              {isAdmin && (
                <Link href="/dashboard" className={styles.outlineBtn}>
                  My dashboard
                </Link>
              )}
            </li>
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            onClick={() => {
              setMobileOpen(false);
              setSearchOpen((open) => !open);
            }}
          >
            {searchOpen ? (
              <X aria-hidden="true" />
            ) : (
              <Search aria-hidden="true" />
            )}
          </button>

          <Link
            href={user ? "/dashboard?tab=wishlist" : "/wishlist"}
            className={styles.iconBtn}
            aria-label={`Wishlist, ${wishlistCount} items`}
          >
            <Heart aria-hidden="true" />
            {wishlistCount > 0 && (
              <span className={styles.badge}>{wishlistCount}</span>
            )}
          </Link>

          <Link
            href={accountHref}
            className={cx(styles.iconBtn, styles.account)}
            aria-label={user ? `Account, ${user.name}` : "Sign in"}
            title={user ? user.name : "Sign in"}
          >
            <User aria-hidden="true" />
          </Link>

          <Link
            href="/cart"
            className={styles.iconBtn}
            aria-label={`Shopping cart, ${cartCount} items`}
          >
            <ShoppingCart aria-hidden="true" />
            {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
          </Link>

          <button
            type="button"
            className={cx(styles.primaryBtn, styles.enquireBtn)}
            onClick={openPopup}
          >
            <Send aria-hidden="true" />
            Enquire now
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className={styles.searchPanel}>
          <form
            role="search"
            action="/explore"
            onSubmit={handleSearch}
            className={styles.search}
          >
            <Search aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              name="search"
              aria-label="Search celebrations"
              placeholder="Search invites, websites, gifts"
              className={styles.searchInput}
            />
            <button type="submit" className={styles.primaryBtn}>
              Search
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Close search"
              onClick={() => setSearchOpen(false)}
            >
              <X aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
