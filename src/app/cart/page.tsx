"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useStore } from "@/components/common/StoreProvider";
import { formatPrice } from "@/lib/format";
import styles from "./CartPage.module.css";

export default function CartPage() {
  const { cartItems, updateCartQty, removeFromCart, showToast } = useStore();
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);
  const [applying, setApplying] = useState(false);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const total = Math.max(0, subtotal - discount);

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplying(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Invalid coupon", "error");
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
          description: data.description,
        });
        showToast(`Coupon ${data.code} applied!`);
      }
    } catch {
      showToast("Unable to validate coupon right now.", "error");
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <h1 className={styles.title}>Your Celebration Cart</h1>

      {cartItems.length === 0 ? (
        <div className={styles.emptyCard}>
          <h2>Your cart is currently empty</h2>
          <p>
            Explore wedding websites, digital invitations, romantic gifts, and interactive party games.
          </p>
          <Link href="/explore" className={styles.primaryBtn}>
            Explore Celebrations
          </Link>
        </div>
      ) : (
        <div className={styles.layout}>
          <div className={styles.itemsCol}>
            {cartItems.map((item) => (
              <article key={item.productId} className={styles.itemCard}>
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  width={120}
                  height={88}
                  className={styles.thumb}
                />

                <div className={styles.itemInfo}>
                  <span className={styles.catLabel}>{item.categoryName}</span>
                  <Link href={`/products/${item.slug}`} className={styles.itemTitle}>
                    {item.title}
                  </Link>
                  <div className={styles.priceRow}>
                    <span className={styles.unitPrice}>
                      {formatPrice(item.unitPrice)}
                    </span>
                    {item.originalPrice > item.unitPrice && (
                      <span className={styles.oldPrice}>
                        {formatPrice(item.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.qtyWrap}>
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    className={styles.qtyBtn}
                    onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                  >
                    −
                  </button>
                  <span className={styles.qtyNum}>{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    className={styles.qtyBtn}
                    onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>

                <div className={styles.lineTotal}>
                  {formatPrice(item.unitPrice * item.quantity)}
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  className={styles.removeBtn}
                  aria-label={`Remove ${item.title}`}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </button>
              </article>
            ))}
          </div>

          <aside className={styles.summaryCard}>
            <h2 className={styles.summaryTitle}>Order Summary</h2>

            <form onSubmit={handleApplyCoupon} className={styles.couponForm}>
              <div className={styles.couponInputWrap}>
                <LocalOfferOutlinedIcon fontSize="small" className={styles.couponIcon} />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Promo code (try CELEBRATE20)"
                  className={styles.couponInput}
                />
              </div>
              <button
                type="submit"
                disabled={applying}
                className={styles.applyBtn}
              >
                {applying ? "..." : "Apply"}
              </button>
            </form>

            {appliedCoupon && (
              <div className={styles.couponSuccess}>
                <span>
                  Applied <strong>{appliedCoupon.code}</strong> (−
                  {formatPrice(appliedCoupon.discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  className={styles.clearCoupon}
                >
                  Remove
                </button>
              </div>
            )}

            <div className={styles.totals}>
              <div className={styles.totalRow}>
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className={styles.totalRow}>
                  <span>Coupon Discount</span>
                  <span className={styles.discountVal}>−{formatPrice(discount)}</span>
                </div>
              )}
              <div className={styles.totalRow}>
                <span>Instant Digital Delivery</span>
                <span className={styles.freeVal}>FREE</span>
              </div>
              <div className={styles.grandRow}>
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <Link
              href={
                appliedCoupon
                  ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
                  : "/checkout"
              }
              className={styles.checkoutBtn}
            >
              <span>Proceed to Checkout</span>
              <ArrowForwardIcon fontSize="small" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
