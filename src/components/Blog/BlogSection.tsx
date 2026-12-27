"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import ScheduleIcon from "@mui/icons-material/Schedule";
import {
  BLOG_CATEGORIES,
  BLOG_POSTS,
  formatBlogDate,
  type BlogCategory,
} from "@/config/blog-data";
import styles from "./BlogSection.module.css";

interface BlogSectionProps {
  /** Compact homepage view shows category filters + full 6-card grid + View All button */
  standalone?: boolean;
}

export function BlogSection({ standalone = false }: BlogSectionProps) {
  const [activeCategory, setActiveCategory] = useState<"All" | BlogCategory>("All");

  const filteredPosts = useMemo(() => {
    if (activeCategory === "All") return BLOG_POSTS;
    return BLOG_POSTS.filter((post) => post.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="blog"
      className={`${styles.section} ${standalone ? styles.sectionStandalone : ""}`}
      aria-labelledby="blog-heading"
    >
      <div className="ct-container">
        {!standalone && (
          <div className={styles.header}>
            <span className={styles.eyebrow}>Celebration Journal</span>
            <h2 id="blog-heading" className={styles.heading}>
              Ideas, Guides &amp; Inspiration
            </h2>
            <p className={styles.lead}>
              Thoughtful guides for birthdays, weddings, anniversaries, Valentine&apos;s Day,
              digital gifting, and effortless celebration hosting.
            </p>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className={styles.filterBar} role="tablist" aria-label="Blog categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "All"}
            onClick={() => setActiveCategory("All")}
            className={`${styles.filterBtn} ${
              activeCategory === "All" ? styles.filterBtnActive : ""
            }`}
          >
            All Articles
          </button>
          {BLOG_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              onClick={() => setActiveCategory(category)}
              className={`${styles.filterBtn} ${
                activeCategory === category ? styles.filterBtnActive : ""
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Responsive Blog Grid */}
        <div className={styles.grid}>
          {filteredPosts.map((post, idx) => (
            <motion.article
              key={post.id}
              layout
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.25) }}
              className={styles.card}
            >
              <Link href={`/blog/${post.slug}`} className={styles.imageWrap}>
                <Image
                  src={post.coverImage}
                  alt={post.coverAlt}
                  width={640}
                  height={360}
                  className={styles.coverImage}
                />
                <span className={styles.categoryBadge}>{post.category}</span>
              </Link>

              <div className={styles.cardBody}>
                <div className={styles.metaRow}>
                  <span className={styles.metaItem}>
                    <CalendarTodayIcon className={styles.metaIcon} />
                    <time dateTime={post.publishedDate}>{formatBlogDate(post.publishedDate)}</time>
                  </span>
                  <span className={styles.metaItem}>
                    <ScheduleIcon className={styles.metaIcon} />
                    {post.readTime}
                  </span>
                </div>

                <h3 className={styles.cardTitle}>
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h3>
                <p className={styles.cardExcerpt}>{post.excerpt}</p>

                <div className={styles.cardFooter}>
                  <Link href={`/blog/${post.slug}`} className={styles.readMoreLink}>
                    <span>Read More</span>
                    <ArrowForwardIcon className={styles.readMoreIcon} />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {!standalone && (
          <div className={styles.viewAllWrap}>
            <Link href="/blog" className={styles.viewAllBtn}>
              <span>Explore All Blog Articles</span>
              <ArrowForwardIcon className={styles.readMoreIcon} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
