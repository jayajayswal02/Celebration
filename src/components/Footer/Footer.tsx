import React from "react";
import Link from "next/link";
import Image from "next/image";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { SocialMediaLinks } from "./SocialMediaLinks";
import styles from "./Footer.module.css";

export interface FooterSocialLinks {
  whatsappUrl: string | null;
  instagramUrl: string | null;
  pinterestUrl: string | null;
  youtubeUrl: string | null;
  facebookUrl?: string | null;
  linkedinUrl?: string | null;
  xUrl?: string | null;
}

interface FooterProps {
  socialLinks: FooterSocialLinks;
}

export function Footer({ socialLinks }: FooterProps) {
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
              <Link href="/cart">Shopping Cart</Link>
            </li>
            <li>
              <Link href="/about">About Us</Link>
            </li>
            <li>
              <Link href="/blog">Blog &amp; Ideas</Link>
            </li>
            <li>
              <Link href="/contact">Contact Us</Link>
            </li>
            <li>
              <Link href="/enquiry">Enquiry</Link>
            </li>
            <li>
              <Link href="/admin">Admin</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className={`ct-container ${styles.socialBar}`} aria-label="Social media">
        <SocialMediaLinks
          links={{
            instagramUrl: socialLinks.instagramUrl,
            pinterestUrl: socialLinks.pinterestUrl,
            youtubeUrl: socialLinks.youtubeUrl,
            facebookUrl: socialLinks.facebookUrl,
            linkedinUrl: socialLinks.linkedinUrl,
            xUrl: socialLinks.xUrl,
          }}
        />
        {socialLinks.whatsappUrl && (
          <a
            href={socialLinks.whatsappUrl}
            className={styles.whatsappLink}
            aria-label="Chat with Celebration Treasure on WhatsApp"
            title="Chat on WhatsApp"
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon />
          </a>
        )}
      </div>

      <div className={`ct-container ${styles.bottomBar}`}>
        <p>&copy; {year} Celebration Treasure. All rights reserved.</p>
        <div className={styles.bottomLinks}>
          <span>Coupon: CELEBRATE20</span>
          <span>•</span>
          <span>Instant Digital Delivery</span>
        </div>
      </div>

      <div className={`ct-container ${styles.poweredByBar}`}>
        <p className={styles.poweredByText}>
          Powered by{" "}
          <a
            href="https://www.gracetechnologies.uk/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.poweredByLink}
          >
            Grace Technologies
          </a>
        </p>
      </div>
    </footer>
  );
}
