import React from "react";
import Link from "next/link";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { ProductCard } from "@/components/common/ProductCard";
import type { ProductCardDTO } from "@/types";
import styles from "./FeaturedProducts.module.css";

export function FeaturedProducts({ products }: { products: ProductCardDTO[] }) {
  return (
    <section className={styles.section} aria-labelledby="featured-products-heading">
      <div className="ct-container">
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>
              <AutoAwesomeIcon className={styles.eyebrowIcon} />
              Curated Bestsellers
            </span>
            <h2 id="featured-products-heading" className={styles.heading}>
              Featured Digital Celebrations
            </h2>
            <p className={styles.subheading}>
              Handcrafted websites, animated invitations, and heartfelt keepsakes loved by thousands of celebrants.
            </p>
          </div>

          <Link href="/explore" className={styles.viewAllLink}>
            <span>View All Products</span>
            <ArrowForwardIcon fontSize="small" />
          </Link>
        </div>

        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
