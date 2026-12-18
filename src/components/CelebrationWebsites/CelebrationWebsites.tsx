import React from "react";
import Link from "next/link";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import LanguageIcon from "@mui/icons-material/Language";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import { ProductCard } from "@/components/common/ProductCard";
import type { ProductCardDTO } from "@/types";
import styles from "./CelebrationWebsites.module.css";

interface Props {
  websiteProducts: ProductCardDTO[];
  invitationProducts: ProductCardDTO[];
}

export function CelebrationWebsites({
  websiteProducts,
  invitationProducts,
}: Props) {
  return (
    <>
      <section className={styles.websitesSection} aria-labelledby="websites-heading">
        <div className="ct-container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.pillTag}>
                <LanguageIcon className={styles.tagIcon} />
                Celebration Website Templates
              </span>
              <h2 id="websites-heading" className={styles.heading}>
                Interactive Microsites for Every Milestone
              </h2>
              <p className={styles.lead}>
                Custom URLs, love-story timelines, live countdowns, RSVP tracking, and shared guest memory vaults.
              </p>
            </div>
            <Link href="/explore?category=celebration-websites" className={styles.outlineBtn}>
              <span>Explore Websites</span>
              <ArrowForwardIcon fontSize="small" />
            </Link>
          </div>

          <div className={styles.grid}>
            {websiteProducts.slice(0, 3).map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </section>

      <section className={styles.invitationsSection} aria-labelledby="invitations-heading">
        <div className="ct-container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.pillTag}>
                <MarkEmailReadOutlinedIcon className={styles.tagIcon} />
                Digital Invitations
              </span>
              <h2 id="invitations-heading" className={styles.heading}>
                Designer e-Invites with Instant RSVP
              </h2>
              <p className={styles.lead}>
                Send animated wax-seal invitations, Save-the-Dates, and heartfelt Thank You eCards in one click.
              </p>
            </div>
            <Link href="/explore?category=digital-invitations" className={styles.outlineBtn}>
              <span>Browse Invitations</span>
              <ArrowForwardIcon fontSize="small" />
            </Link>
          </div>

          <div className={styles.grid}>
            {invitationProducts.slice(0, 3).map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
