"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import styles from "./BreadcrumbBack.module.css";

const ROUTE_LABELS: Record<string, string> = {
  about: "About",
  admin: "Admin",
  cart: "Cart",
  celebrate: "Celebration",
  checkout: "Checkout",
  contact: "Contact",
  dashboard: "Dashboard",
  enquiry: "Enquiry",
  explore: "Explore",
  games: "Games",
  login: "Login",
  products: "Products",
  register: "Register",
  wishlist: "Wishlist",
};

function formatSegment(segment: string): string {
  return (
    ROUTE_LABELS[segment.toLowerCase()] ??
    segment.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

export function BreadcrumbBack() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/" || pathname === "") {
    return null;
  }

  const segments = pathname.split("/").filter(Boolean);
  const hasPageBreadcrumb =
    (segments[0] === "products" && segments.length > 1) ||
    (segments[0] === "games" && segments.length === 2);

  function handleBack() {
    const referrer = document.referrer;
    if (referrer) {
      try {
        if (new URL(referrer).origin === window.location.origin) {
          router.back();
          return;
        }
      } catch {
        // Fall back to the home page when the referrer is not a valid URL.
      }
    }

    router.push("/");
  }

  return (
    <div className={styles.bar}>
      <div className={`ct-container ${styles.inner}`}>
        <button type="button" className={styles.backButton} onClick={handleBack}>
          <ArrowBackRoundedIcon fontSize="small" />
          <span>Back</span>
        </button>

        {!hasPageBreadcrumb && (
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <ol>
              
              {segments.map((segment, index) => {
                const href = `/${segments.slice(0, index + 1).join("/")}`;
                const isCurrent = index === segments.length - 1;

                return (
                  <li key={href}>
                    <ChevronRightRoundedIcon
                      className={styles.separator}
                      aria-hidden="true"
                    />
                    {isCurrent ? (
                      <span aria-current="page">{formatSegment(segment)}</span>
                    ) : (
                      <Link href={href}>{formatSegment(segment)}</Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </div>
    </div>
  );
}
