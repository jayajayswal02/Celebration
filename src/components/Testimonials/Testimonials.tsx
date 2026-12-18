import React from "react";
import StarIcon from "@mui/icons-material/Star";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import { TESTIMONIALS_DATA } from "@/config/catalog-data";
import styles from "./Testimonials.module.css";

export function Testimonials() {
  return (
    <section className={styles.section} aria-labelledby="testimonials-heading">
      <div className="ct-container">
        <div className={styles.header}>
          <span className={styles.eyebrow}>Loved by Celebrants</span>
          <h2 id="testimonials-heading" className={styles.heading}>
            Stories from Happy Celebrations
          </h2>
          <p className={styles.lead}>
            Real couples, families, and party hosts making every milestone unforgettable.
          </p>
        </div>

        <div className={styles.grid}>
          {TESTIMONIALS_DATA.map((item) => (
            <article key={item.id} className={styles.card}>
              <div className={styles.topRow}>
                <div className={styles.stars} aria-label={`${item.rating} out of 5 stars`}>
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <StarIcon key={idx} className={styles.starIcon} />
                  ))}
                </div>
                <FormatQuoteIcon className={styles.quoteIcon} />
              </div>

              <p className={styles.quote}>&ldquo;{item.quote}&rdquo;</p>

              <div className={styles.authorBlock}>
                <span className={styles.avatar}>{item.name.charAt(0)}</span>
                <div>
                  <div className={styles.name}>{item.name}</div>
                  <div className={styles.occasion}>{item.occasion}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
