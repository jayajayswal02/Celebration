import React from "react";
import Link from "next/link";
import Image from "next/image";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import styles from "./Footer.module.css";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={`ct-container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoBadge}>
              <Image
                src="/images/brand/celebration-treasure-logo.png"
                alt="Celebration Treasure logo"
                width={56}
                height={56}
                className={styles.logoImage}
              />
            </span>
            <span className={styles.logoTitle}>Celebration Treasure</span>
          </Link>
          <p className={styles.tagline}>Every Celebration. One Destination.</p>
          <p className={styles.about}>
            Discover personalized digital celebration websites, animated invitations,
            heartfelt gifts, and interactive experiences crafted to turn every milestone
            into a memory worth keeping.
          </p>
          <div className={styles.trustBadge}>
            <VerifiedUserIcon fontSize="small" />
            <span>Secured by Razorpay &amp; Encrypted Checkout</span>
          </div>
        </div>

        <div>
          <h3 className={styles.colHeading}>Marketplace</h3>
          <ul className={styles.linkList}>
            <li>
              <Link href="/explore?category=celebration-websites">Celebration Websites</Link>
            </li>
            <li>
              <Link href="/explore?category=digital-invitations">Digital Invitations</Link>
            </li>
            <li>
              <Link href="/explore?category=digital-gifts">Digital Gifts &amp; eCards</Link>
            </li>
            <li>
              <Link href="/explore?category=interactive-experiences">Interactive Experiences</Link>
            </li>
            <li>
              <Link href="/celebrate/aarav-ananya-wedding">Live Demo Celebration</Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className={styles.colHeading}>Popular Occasions</h3>
          <ul className={styles.linkList}>
            <li>
              <Link href="/explore?occasion=wedding">Wedding Celebrations</Link>
            </li>
            <li>
              <Link href="/explore?occasion=birthday">Birthday Parties</Link>
            </li>
            <li>
              <Link href="/explore?occasion=anniversary">Anniversaries</Link>
            </li>
            <li>
              <Link href="/explore?occasion=valentines-day">Valentine&apos;s &amp; Rose Day</Link>
            </li>
            <li>
              <Link href="/explore?occasion=baby-shower">Baby Shower &amp; Festivals</Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className={styles.colHeading}>Account &amp; Support</h3>
          <ul className={styles.linkList}>
            <li>
              <Link href="/dashboard">Customer Dashboard</Link>
            </li>
            <li>
              <Link href="/cart">Shopping Cart</Link>
            </li>
            <li>
              <Link href="/login">Sign In / Register</Link>
            </li>
            <li>
              <Link href="/about">About Us</Link>
            </li>
            <li>
              <Link href="/admin">Admin Portal</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className={`ct-container ${styles.bottomBar}`}>
        <p>&copy; {year} Celebration Treasure. All rights reserved.</p>
        <div className={styles.bottomLinks}>
          <span>Coupon: CELEBRATE20</span>
          <span>•</span>
          <span>Instant Digital Delivery</span>
        </div>
      </div>
    </footer>
  );
}
