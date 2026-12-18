"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import type { OccasionItem } from "@/types";
import styles from "./ExploreOccasions.module.css";

export function ExploreOccasions({ occasions }: { occasions: OccasionItem[] }) {
  return (
    <section className={styles.section} aria-labelledby="explore-occasion-heading">
      <div className="ct-container">
        <div className={styles.headerBlock}>
          <span className={styles.topHeart} aria-hidden="true">
            <svg width="24" height="22" viewBox="0 0 24 22" fill="none">
              <path
                d="M12 20 C12 20 2 13.5 2 7 C2 3.8 4.6 1.5 7.6 1.5 C9.5 1.5 11.1 2.5 12 4 C12.9 2.5 14.5 1.5 16.4 1.5 C19.4 1.5 22 3.8 22 7 C22 13.5 12 20 12 20 Z"
                stroke="#C99636"
                strokeWidth="1.6"
                fill="none"
              />
            </svg>
          </span>
          <div className={styles.titleRow}>
            <span className={styles.line} aria-hidden="true" />
            <h2 id="explore-occasion-heading" className={styles.heading}>
              Explore by Occasion
            </h2>
            <span className={styles.line} aria-hidden="true" />
          </div>
        </div>

        <div className={styles.grid}>
          {occasions.map((occ, idx) => (
            <motion.div
              key={occ.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.32, delay: idx * 0.03 }}
            >
              <Link
                href={`/explore?occasion=${encodeURIComponent(occ.slug)}`}
                className={styles.card}
              >
                <div className={styles.imageWrap}>
                  <Image
                    src={occ.imageUrl}
                    alt={occ.name}
                    width={240}
                    height={196}
                    className={styles.image}
                  />
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.cardText}>
                    <h3 className={styles.cardTitle}>{occ.name}</h3>
                    <p className={styles.cardTagline}>{occ.shortTagline}</p>
                  </div>
                  <span className={styles.arrowCircle} aria-hidden="true">
                    <ArrowForwardIcon className={styles.arrowIcon} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
