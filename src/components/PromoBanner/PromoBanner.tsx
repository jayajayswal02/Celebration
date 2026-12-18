import React from "react";
import Link from "next/link";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import styles from "./PromoBanner.module.css";

export function PromoBanner() {
  return (
    <section className={styles.section} aria-label="Celebration Treasure Highlight">
      <div className="ct-container">
        <div className={styles.outerWrap}>
          {/* Decorative gold stars flanking pill */}
          <svg
            className={styles.starLeft}
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 1 L14.6 8.6 L22.5 9.2 L16.2 14 L18.4 21.8 L12 17.3 L5.6 21.8 L7.8 14 L1.5 9.2 L9.4 8.6 Z"
              fill="#E5BC5B"
            />
          </svg>

          <div className={styles.banner}>
            <div className={styles.leftContent}>
              <span className={styles.giftBadge} aria-hidden="true">
                <CardGiftcardIcon />
              </span>
              <p className={styles.text}>
                From heartfelt invitations to interactive celebrations — find everything you
                need to make your special moments magical!
              </p>
            </div>

            <Link href="/explore" className={styles.ctaBtn}>
              <span>Start Exploring</span>
              <ArrowForwardIcon fontSize="small" />
            </Link>
          </div>

          <svg
            className={styles.starRight}
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 1 L14.6 8.6 L22.5 9.2 L16.2 14 L18.4 21.8 L12 17.3 L5.6 21.8 L7.8 14 L1.5 9.2 L9.4 8.6 Z"
              fill="#E5BC5B"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
