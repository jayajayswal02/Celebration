"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import StarIcon from "@mui/icons-material/Star";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { TESTIMONIALS_DATA } from "@/config/catalog-data";
import styles from "./Testimonials.module.css";

function useCardsPerView(): number {
  const [count, setCount] = useState(3);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth < 680) setCount(1);
      else if (window.innerWidth < 1040) setCount(2);
      else setCount(3);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return count;
}

export function Testimonials() {
  const cardsPerView = useCardsPerView();
  const total = TESTIMONIALS_DATA.length;
  const maxStart = Math.max(0, total - cardsPerView);

  const [startIndex, setStartIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setStartIndex((prev) => Math.min(prev, maxStart));
  }, [maxStart]);

  useEffect(() => {
    if (paused || maxStart === 0) return;
    const timer = window.setInterval(() => {
      setStartIndex((prev) => (prev >= maxStart ? 0 : prev + 1));
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, maxStart]);

  const handlePrev = () => {
    setStartIndex((prev) => (prev <= 0 ? maxStart : prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev >= maxStart ? 0 : prev + 1));
  };

  const visibleItems = TESTIMONIALS_DATA.slice(startIndex, startIndex + cardsPerView);

  return (
    <section
      className={styles.section}
      aria-labelledby="testimonials-heading"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="ct-container">
        <div className={styles.header}>
          <span className={styles.eyebrow}>Celebration Stories Preview</span>
          <h2 id="testimonials-heading" className={styles.heading}>
            Testimonials Showcase
          </h2>
          <p className={styles.lead}>
            Preview how customer feedback appears across our celebration websites, invitations,
            and digital gifts.
          </p>
          <p className={styles.sampleNotice} role="note">
            <InfoOutlinedIcon className={styles.noticeIcon} />
            <span>
              Clearly marked sample content shown below until verified customer reviews are added.
            </span>
          </p>
        </div>

        <div className={styles.carouselShell}>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous testimonials"
            className={`${styles.navBtn} ${styles.navBtnPrev}`}
          >
            <ChevronLeftIcon />
          </button>

          <div className={styles.viewport}>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${startIndex}-${cardsPerView}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className={styles.grid}
                style={{ gridTemplateColumns: `repeat(${cardsPerView}, minmax(0, 1fr))` }}
              >
                {visibleItems.map((item) => (
                  <article key={item.id} className={styles.card}>
                    <div>
                      <div className={styles.topRow}>
                        <div className={styles.stars} aria-label={`${item.rating} out of 5 stars`}>
                          {Array.from({ length: item.rating }).map((_, idx) => (
                            <StarIcon key={idx} className={styles.starIcon} />
                          ))}
                        </div>
                        <span className={styles.sampleBadge}>Sample</span>
                      </div>

                      <FormatQuoteIcon className={styles.quoteIcon} />
                      <p className={styles.quote}>&ldquo;{item.quote}&rdquo;</p>
                    </div>

                    <div className={styles.authorBlock}>
                      <span className={styles.avatar} aria-hidden="true">
                        {item.initials}
                      </span>
                      <div className={styles.authorMeta}>
                        <div className={styles.name}>{item.name}</div>
                        <div className={styles.occasion}>
                          {item.occasion} &middot; {item.serviceUsed}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next testimonials"
            className={`${styles.navBtn} ${styles.navBtnNext}`}
          >
            <ChevronRightIcon />
          </button>
        </div>

        {/* Pagination Dots */}
        <div className={styles.dotsRow} role="tablist" aria-label="Testimonial slides">
          {Array.from({ length: maxStart + 1 }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={startIndex === idx}
              aria-label={`Show slide ${idx + 1}`}
              onClick={() => setStartIndex(idx)}
              className={`${styles.dot} ${startIndex === idx ? styles.dotActive : ""}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
