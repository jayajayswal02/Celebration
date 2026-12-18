"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import StarIcon from "@mui/icons-material/Star";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { useStore } from "@/components/common/StoreProvider";
import { calcDiscountPercent, formatPrice } from "@/lib/format";
import type { ProductCardDTO } from "@/types";
import styles from "./ProductCard.module.css";

export function ProductCard({ product }: { product: ProductCardDTO }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const wishlisted = isWishlisted(product.id);
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const displayPrice = product.discountPrice ?? product.price;

  return (
    <motion.article
      className={styles.card}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22 }}
    >
      <div className={styles.mediaWrap}>
        <Link href={`/products/${product.slug}`} className={styles.imageLink}>
          <Image
            src={product.imageUrl}
            alt={product.title}
            width={420}
            height={300}
            className={styles.image}
          />
        </Link>

        {product.badge && <span className={styles.badge}>{product.badge}</span>}
        {discountPct > 0 && (
          <span className={styles.discountTag}>{discountPct}% OFF</span>
        )}

        <button
          type="button"
          className={`${styles.wishBtn} ${wishlisted ? styles.wishBtnActive : ""}`}
          onClick={() => toggleWishlist(product.id, product.title)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          {wishlisted ? (
            <FavoriteIcon fontSize="small" />
          ) : (
            <FavoriteBorderIcon fontSize="small" />
          )}
        </button>
      </div>

      <div className={styles.body}>
        <div className={styles.metaRow}>
          <span className={styles.category}>{product.categoryName}</span>
          <span className={styles.rating}>
            <StarIcon className={styles.starIcon} />
            <span>{product.ratingAvg.toFixed(1)}</span>
            <span className={styles.reviewCount}>({product.reviewCount})</span>
          </span>
        </div>

        <Link href={`/products/${product.slug}`} className={styles.titleLink}>
          <h3 className={styles.title}>{product.title}</h3>
        </Link>

        <p className={styles.description}>{product.shortDescription}</p>

        <div className={styles.footer}>
          <div className={styles.priceBlock}>
            <span className={styles.price}>
              {formatPrice(displayPrice, product.currency)}
            </span>
            {product.discountPrice && product.discountPrice < product.price && (
              <span className={styles.originalPrice}>
                {formatPrice(product.price, product.currency)}
              </span>
            )}
          </div>

          <div className={styles.actions}>
            <Link
              href={`/products/${product.slug}#live-preview`}
              className={styles.previewBtn}
              title="Live Preview"
              aria-label={`Live preview ${product.title}`}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </Link>
            <button
              type="button"
              className={styles.cartBtn}
              onClick={() => addToCart(product, 1)}
            >
              <ShoppingBagOutlinedIcon className={styles.cartIcon} />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
