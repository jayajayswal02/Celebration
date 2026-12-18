"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import SearchIcon from "@mui/icons-material/Search";
import TuneIcon from "@mui/icons-material/Tune";
import { ProductCard } from "@/components/common/ProductCard";
import { MAIN_CATEGORIES, OCCASIONS_DATA } from "@/config/catalog-data";
import type { ProductCardDTO } from "@/types";
import styles from "./ExploreCatalog.module.css";

interface Props {
  initialProducts: ProductCardDTO[];
  initialCategory?: string;
  initialOccasion?: string;
  initialSearch?: string;
}

const PAGE_SIZE = 9;

export function ExploreCatalog({
  initialProducts,
  initialCategory = "",
  initialOccasion = "",
  initialSearch = "",
}: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [sort, setSort] = useState<"featured" | "price-asc" | "price-desc" | "rating">("featured");
  const [maxPrice, setMaxPrice] = useState<number>(3000);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearch(initialSearch);
    setCategory(initialCategory);
    setOccasion(initialOccasion);
    setPage(1);
  }, [initialSearch, initialCategory, initialOccasion]);

  const filtered = useMemo(() => {
    const list = initialProducts.filter((item) => {
      if (category && item.categorySlug !== category) return false;
      if (occasion) {
        const occ = occasion.toLowerCase();
        const hit =
          item.tags.some((t) => t.toLowerCase().includes(occ)) ||
          item.title.toLowerCase().includes(occ) ||
          item.shortDescription.toLowerCase().includes(occ);
        if (!hit) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${item.title} ${item.shortDescription} ${item.categoryName} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const effectivePrice = item.discountPrice ?? item.price;
      if (effectivePrice > maxPrice) return false;
      return true;
    });

    if (sort === "price-asc") {
      list.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    } else if (sort === "price-desc") {
      list.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    } else if (sort === "rating") {
      list.sort((a, b) => b.ratingAvg - a.ratingAvg);
    }
    return list;
  }, [initialProducts, category, occasion, search, sort, maxPrice]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function resetFilters() {
    setSearch("");
    setCategory("");
    setOccasion("");
    setSort("featured");
    setMaxPrice(3000);
    setPage(1);
    router.replace("/explore");
  }

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <div className={styles.topBanner}>
        <div>
          <span className={styles.eyebrow}>Celebration Marketplace</span>
          <h1 className={styles.title}>
            {category
              ? MAIN_CATEGORIES.find((c) => c.slug === category)?.name ??
                "Explore Celebrations"
              : occasion
              ? `${OCCASIONS_DATA.find((o) => o.slug === occasion)?.name ?? occasion} Collection`
              : "Explore All Digital Celebrations"}
          </h1>
          <p className={styles.subtitle}>
            Discover customizable websites, designer invitations, heartfelt digital gifts, and playable experiences.
          </p>
        </div>

        <div className={styles.searchPill}>
          <SearchIcon className={styles.searchIcon} />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search wedding, birthday, rose day, quiz..."
            className={styles.searchInput}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className={styles.tabsRow} role="tablist" aria-label="Category filter">
        <button
          type="button"
          className={`${styles.tabBtn} ${category === "" ? styles.tabActive : ""}`}
          onClick={() => {
            setCategory("");
            setPage(1);
          }}
        >
          All Categories
        </button>
        {MAIN_CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            className={`${styles.tabBtn} ${
              category === cat.slug ? styles.tabActive : ""
            }`}
            onClick={() => {
              setCategory(cat.slug);
              setPage(1);
            }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className={styles.layout}>
        {/* Sidebar Filters */}
        <aside className={styles.sidebar}>
          <div className={styles.filterHeader}>
            <span className={styles.filterTitle}>
              <TuneIcon fontSize="small" />
              <span>Filters</span>
            </span>
            <button type="button" onClick={resetFilters} className={styles.resetBtn}>
              Reset
            </button>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="occ-select" className={styles.filterLabel}>
              Occasion
            </label>
            <select
              id="occ-select"
              value={occasion}
              onChange={(e) => {
                setOccasion(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="">All Occasions</option>
              {OCCASIONS_DATA.map((occ) => (
                <option key={occ.slug} value={occ.slug}>
                  {occ.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="sort-select" className={styles.filterLabel}>
              Sort By
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) =>
                setSort(
                  e.target.value as "featured" | "price-asc" | "price-desc" | "rating"
                )
              }
              className={styles.select}
            >
              <option value="featured">Featured &amp; Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="price-range" className={styles.filterLabel}>
              Max Price: <strong>₹{maxPrice}</strong>
            </label>
            <input
              id="price-range"
              type="range"
              min={299}
              max={3000}
              step={100}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className={styles.range}
            />
          </div>
        </aside>

        {/* Product Results */}
        <div className={styles.resultsCol}>
          <div className={styles.resultsMeta}>
            <span>
              Showing <strong>{pagedProducts.length}</strong> of{" "}
              <strong>{filtered.length}</strong> celebration products
            </span>
          </div>

          {pagedProducts.length === 0 ? (
            <div className={styles.emptyState}>
              <h2>No matching celebrations found</h2>
              <p>Try clearing your search or widening your occasion and price filters.</p>
              <button type="button" onClick={resetFilters} className={styles.primaryBtn}>
                Show All Products
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {pagedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={styles.pageBtn}
              >
                Previous
              </button>
              <span className={styles.pageIndicator}>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className={styles.pageBtn}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
