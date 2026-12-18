"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section className={styles.hero}>
      {/* Decorative left floating balloon & ribbon SVG */}
      <motion.div
        className={styles.leftBalloon}
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden="true"
      >
        <svg width="78" height="120" viewBox="0 0 78 120" fill="none">
          <defs>
            <radialGradient id="heroBalloonL" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#E4B8F7" />
              <stop offset="55%" stopColor="#A964CC" />
              <stop offset="100%" stopColor="#6D2E93" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="44" rx="28" ry="34" fill="url(#heroBalloonL)" opacity="0.88" />
          <ellipse cx="22" cy="30" rx="7" ry="11" fill="#FFFFFF" opacity="0.32" transform="rotate(-18 22 30)" />
          <path d="M32 78 Q26 96 36 116" stroke="#C99636" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        </svg>
      </motion.div>

      <div className={`ct-container ${styles.grid}`}>
        {/* Left Content Column */}
        <motion.div
          className={styles.content}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          {/* Decorative Heart & Golden Ribbon Flourish */}
          <div className={styles.flourish} aria-hidden="true">
            <svg width="248" height="32" viewBox="0 0 248 32" fill="none">
              <path
                d="M18 19 C18 19 10 13.5 10 8.5 C10 5.5 12.4 3.5 15 3.5 C16.6 3.5 17.6 4.4 18 5.5 C18.4 4.4 19.4 3.5 21 3.5 C23.6 3.5 26 5.5 26 8.5 C26 13.5 18 19 18 19 Z"
                stroke="#B31D6B"
                strokeWidth="1.7"
                fill="none"
              />
              <path
                d="M42 19 C70 21 94 12 114 14"
                stroke="#D4A037"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <path
                d="M132 25 C132 25 119 16.5 119 9.5 C119 5.5 122.4 2.5 126.5 2.5 C129 2.5 131 3.8 132 5.6 C133 3.8 135 2.5 137.5 2.5 C141.6 2.5 145 5.5 145 9.5 C145 16.5 132 25 132 25 Z"
                stroke="#C99636"
                strokeWidth="1.8"
                fill="#F7E1A0"
                fillOpacity="0.45"
              />
              <path
                d="M150 14 C170 12 198 20 232 16"
                stroke="#D4A037"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>
          </div>

          <h1 className={styles.headline}>
            Make Every Celebration
            <br />
            a <span className={styles.headlineAccent}>Memory Worth Keeping.</span>
          </h1>

          <p className={styles.subtitle}>
            Discover personalized digital celebrations, beautiful invitations, interactive
            experiences, and unforgettable gifts — all in one place.
          </p>

          <div className={styles.ctaRow}>
            <Link href="/explore" className={styles.primaryBtn}>
              <CardGiftcardIcon fontSize="small" />
              <span>Explore Celebrations</span>
              <ArrowForwardIcon fontSize="small" />
            </Link>

            <Link href="/explore?category=digital-gifts" className={styles.secondaryBtn}>
              <DiamondOutlinedIcon fontSize="small" className={styles.diamondIcon} />
              <span>Discover Digital Gifts</span>
            </Link>
          </div>
        </motion.div>

        {/* Right Visual Column */}
        <motion.div
          className={styles.visualWrap}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1 }}
        >
          <motion.div
            className={styles.heroArtFrame}
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <Image
              src="/images/hero/celebration-hero.jpg"
              alt="Celebration Treasure luxury purple gift box with birthday, wedding, anniversary, and Valentine's invitation cards"
              width={860}
              height={484}
              priority
              className={styles.heroImage}
            />
          </motion.div>

          {/* Subtle floating SVG sparkles */}
          <motion.svg
            className={styles.sparkleTop}
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 3.4, repeat: Infinity }}
            aria-hidden="true"
          >
            <path d="M14 2 L16.8 11.2 L26 14 L16.8 16.8 L14 26 L11.2 16.8 L2 14 L11.2 11.2 Z" fill="#E5BC5B" />
          </motion.svg>
        </motion.div>
      </div>

      {/* Soft curved bottom edge blending into Benefits Bar */}
      <div className={styles.bottomCurve} aria-hidden="true">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className={styles.curveSvg}>
          <path
            d="M0,18 Q360,54 720,38 T1440,18 L1440,60 L0,60 Z"
            fill="#fdf6fa"
          />
        </svg>
      </div>
    </section>
  );
}
