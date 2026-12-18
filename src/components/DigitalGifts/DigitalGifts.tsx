import React from "react";
import Link from "next/link";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import SportsEsportsOutlinedIcon from "@mui/icons-material/SportsEsportsOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { ProductCard } from "@/components/common/ProductCard";
import type { ProductCardDTO } from "@/types";
import styles from "./DigitalGifts.module.css";

interface Props {
  giftProducts: ProductCardDTO[];
  experienceProducts: ProductCardDTO[];
}

export function DigitalGifts({ giftProducts, experienceProducts }: Props) {
  return (
    <section className={styles.wrapper} aria-labelledby="digital-gifts-heading">
      <div className="ct-container">
        {/* Digital Gifts & eCards */}
        <div className={styles.block}>
          <div className={styles.header}>
            <div>
              <span className={styles.badge}>
                <CardGiftcardIcon className={styles.badgeIcon} />
                Digital Gifts &amp; eCards
              </span>
              <h2 id="digital-gifts-heading" className={styles.heading}>
                Romantic Surprises &amp; Keepsake Boxes
              </h2>
              <p className={styles.lead}>
                From Rose Day blooms to 7-Day Valentine surprise vaults and golden Promise Day vows.
              </p>
            </div>
            <Link href="/explore?category=digital-gifts" className={styles.moreBtn}>
              <span>All Digital Gifts</span>
              <ArrowForwardIcon fontSize="small" />
            </Link>
          </div>

          <div className={styles.grid3}>
            {giftProducts.slice(0, 3).map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>

        {/* Interactive Celebration Experiences */}
        <div className={styles.experienceBanner}>
          <div className={styles.expText}>
            <span className={styles.badge}>
              <SportsEsportsOutlinedIcon className={styles.badgeIcon} />
              Interactive Celebration Experiences
            </span>
            <h2 className={styles.heading}>
              Playable Quizzes, Games &amp; Shared Memory Walls
            </h2>
            <p className={styles.lead}>
              Bring guests together across distances with live trivia leaderboards, collaborative guestbooks, and shared photo &amp; video galleries.
            </p>
            <div className={styles.expActions}>
              <Link
                href="/explore?category=interactive-experiences"
                className={styles.primaryLink}
              >
                <span>Explore Experiences</span>
                <ArrowForwardIcon fontSize="small" />
              </Link>
              <Link
                href="/celebrate/aarav-ananya-wedding"
                className={styles.demoLink}
              >
                Try Live Demo Celebration
              </Link>
            </div>
          </div>

          <div className={styles.expCards}>
            {experienceProducts.slice(0, 2).map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
