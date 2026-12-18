"use client";

import React from "react";
import Link from "next/link";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { ProductCard } from "@/components/common/ProductCard";
import { useStore } from "@/components/common/StoreProvider";
import { CATALOG_PRODUCTS } from "@/config/catalog-data";
import styles from "./WishlistPage.module.css";

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const savedProducts = CATALOG_PRODUCTS.filter((p) =>
    wishlistIds.includes(p.id)
  );

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Saved Favorites</span>
          <h1 className={styles.title}>Your Celebration Wishlist</h1>
        </div>
        <Link href="/explore" className={styles.exploreLink}>
          Explore More Products
        </Link>
      </div>

      {savedProducts.length === 0 ? (
        <div className={styles.emptyCard}>
          <FavoriteBorderIcon className={styles.emptyIcon} />
          <h2>No saved celebrations yet</h2>
          <p>
            Tap the heart icon on any digital wedding site, invitation, or gift to save it here.
          </p>
          <Link href="/explore" className={styles.primaryBtn}>
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className={styles.grid}>
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
