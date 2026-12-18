"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import StarIcon from "@mui/icons-material/Star";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { useStore } from "@/components/common/StoreProvider";
import { ProductCard } from "@/components/common/ProductCard";
import { CelebrationExperienceRenderer } from "@/components/CelebrationEngine/CelebrationExperienceRenderer";
import {
  CELEBRATION_THEMES,
  SAMPLE_DEMO_CUSTOM_DATA,
} from "@/config/catalog-data";
import { calcDiscountPercent, formatDate, formatPrice } from "@/lib/format";
import type {
  CustomizationFieldDTO,
  ProductCardDTO,
  ReviewDTO,
} from "@/types";
import styles from "./ProductDetailView.module.css";

interface Props {
  product: ProductCardDTO;
  reviews: ReviewDTO[];
  customizationFields: CustomizationFieldDTO[];
  relatedProducts: ProductCardDTO[];
}

export function ProductDetailView({
  product,
  reviews: initialReviews,
  customizationFields,
  relatedProducts,
}: Props) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted, user, showToast } = useStore();
  const [selectedImage, setSelectedImage] = useState(product.imageUrl);
  const [previewTheme, setPreviewTheme] = useState("royal-lavender");
  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const effectivePrice = product.discountPrice ?? product.price;

  async function handleBuyNow() {
    await addToCart(product, 1);
    router.push("/cart");
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle.trim() || undefined,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to submit review.", "error");
      } else if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setReviewTitle("");
        setReviewComment("");
        showToast("Thank you for your review!");
      }
    } catch {
      showToast("Network error while submitting review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href={`/explore?category=${product.categorySlug}`}>
          {product.categoryName}
        </Link>
        <span>/</span>
        <span>{product.title}</span>
      </nav>

      {/* Main Product Hero */}
      <div className={styles.mainGrid}>
        <div className={styles.galleryCol}>
          <div className={styles.mainImageWrap}>
            <Image
              src={selectedImage}
              alt={product.title}
              width={640}
              height={460}
              priority
              className={styles.mainImage}
            />
            {product.badge && (
              <span className={styles.badge}>{product.badge}</span>
            )}
          </div>

          {product.galleryImages.length > 1 && (
            <div className={styles.thumbsRow}>
              {product.galleryImages.map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`${styles.thumbBtn} ${
                    selectedImage === img ? styles.thumbActive : ""
                  }`}
                >
                  <Image
                    src={img}
                    alt={product.title}
                    width={100}
                    height={72}
                    className={styles.thumbImg}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={styles.infoCol}>
          <div className={styles.topMeta}>
            <span className={styles.catPill}>{product.categoryName}</span>
            <span className={styles.ratingBadge}>
              <StarIcon className={styles.starIcon} />
              <strong>{product.ratingAvg.toFixed(1)}</strong>
              <span>({product.reviewCount} reviews)</span>
            </span>
          </div>

          <h1 className={styles.title}>{product.title}</h1>
          <p className={styles.description}>{product.description}</p>

          <div className={styles.priceBox}>
            <span className={styles.price}>
              {formatPrice(effectivePrice, product.currency)}
            </span>
            {product.discountPrice && product.discountPrice < product.price && (
              <>
                <span className={styles.oldPrice}>
                  {formatPrice(product.price, product.currency)}
                </span>
                <span className={styles.saveTag}>Save {discountPct}%</span>
              </>
            )}
          </div>

          <div className={styles.ctaRow}>
            <button
              type="button"
              onClick={() => addToCart(product, 1)}
              className={styles.primaryBtn}
            >
              <ShoppingBagOutlinedIcon fontSize="small" />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className={styles.buyBtn}
            >
              Buy Now &amp; Customize
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.title)}
              className={`${styles.wishBtn} ${wishlisted ? styles.wishActive : ""}`}
              aria-label="Toggle wishlist"
            >
              {wishlisted ? <FavoriteIcon /> : <FavoriteBorderIcon />}
            </button>
          </div>

          <a href="#live-preview" className={styles.previewJump}>
            <VisibilityOutlinedIcon fontSize="small" />
            <span>Launch Interactive Live Preview Below</span>
          </a>

          {/* Included Features */}
          <div className={styles.panel}>
            <h2 className={styles.panelTitle}>What&apos;s Included</h2>
            <ul className={styles.featuresList}>
              {product.features.map((feat) => (
                <li key={feat} className={styles.featureItem}>
                  <CheckCircleOutlineIcon className={styles.checkIcon} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Customization Options Summary */}
          <div className={styles.panel}>
            <h2 className={styles.panelTitle}>
              <AutoFixHighIcon fontSize="small" className={styles.customIcon} />
              <span>Supported Customization Fields</span>
            </h2>
            <div className={styles.customChips}>
              {customizationFields.map((field) => (
                <span key={field.id} className={styles.customChip}>
                  {field.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Interactive Preview */}
      <section id="live-preview" className={styles.previewSection}>
        <div className={styles.previewHeader}>
          <div>
            <span className={styles.eyebrow}>Try Before You Buy</span>
            <h2 className={styles.sectionHeading}>
              Interactive Live Product Preview
            </h2>
            <p className={styles.sectionSub}>
              Switch color themes, test the countdown, play the quiz, and sign the demo guestbook.
            </p>
          </div>

          <div className={styles.themeBar}>
            {CELEBRATION_THEMES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setPreviewTheme(t.key)}
                className={`${styles.themeBtn} ${
                  previewTheme === t.key ? styles.themeBtnActive : ""
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <CelebrationExperienceRenderer
          celebrationId={`demo-${product.id}`}
          title={product.title}
          occasionType={product.categoryName}
          themeKey={previewTheme}
          customData={{
            ...SAMPLE_DEMO_CUSTOM_DATA,
            headline: `${product.title} — Live Demo`,
          }}
          initialWishes={[
            {
              id: "demo-w1",
              authorName: "Riya & Kabir",
              message: "Such a magical design! Wishing you endless joy!",
            },
          ]}
          initialLeaderboard={[
            { name: "Riya", score: 300 },
            { name: "Kabir", score: 200 },
          ]}
          isDemoMode
        />
      </section>

      {/* Customer Reviews */}
      <section className={styles.reviewsSection}>
        <h2 className={styles.sectionHeading}>Customer Reviews ({reviews.length})</h2>
        <div className={styles.reviewsGrid}>
          <div className={styles.reviewsList}>
            {reviews.map((rev) => (
              <article key={rev.id} className={styles.reviewCard}>
                <div className={styles.revTop}>
                  <strong>{rev.authorName}</strong>
                  <span className={styles.revStars}>
                    {"★".repeat(rev.rating)}
                  </span>
                </div>
                {rev.title && <h3 className={styles.revTitle}>{rev.title}</h3>}
                <p className={styles.revComment}>{rev.comment}</p>
                <div className={styles.revMeta}>
                  {rev.isVerifiedPurchase && (
                    <span className={styles.verifiedTag}>Verified Purchase</span>
                  )}
                  <span>{formatDate(rev.createdAt)}</span>
                </div>
              </article>
            ))}
          </div>

          <form onSubmit={handleReviewSubmit} className={styles.reviewForm}>
            <h3 className={styles.formHeading}>Write a Review</h3>
            {!user && (
              <p className={styles.loginHint}>
                Please <Link href="/login">sign in</Link> to publish a verified review.
              </p>
            )}
            <label className={styles.fieldLabel}>
              Rating
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className={styles.input}
              >
                <option value={5}>5 Stars — Magical</option>
                <option value={4}>4 Stars — Great</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Needs Improvement</option>
              </select>
            </label>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review headline"
              className={styles.input}
            />
            <textarea
              required
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share how you used this celebration product..."
              className={styles.textarea}
            />
            <button
              type="submit"
              disabled={submittingReview || !user}
              className={styles.primaryBtn}
            >
              {submittingReview ? "Posting..." : "Submit Review"}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      <section className={styles.relatedSection}>
        <h2 className={styles.sectionHeading}>You May Also Love</h2>
        <div className={styles.relatedGrid}>
          {relatedProducts.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
