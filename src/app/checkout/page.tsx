"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import confetti from "canvas-confetti";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { useStore } from "@/components/common/StoreProvider";
import { formatPrice } from "@/lib/format";
import { checkoutCreateOrderSchema } from "@/lib/validators";
import styles from "./CheckoutPage.module.css";

type BillingValues = z.infer<typeof checkoutCreateOrderSchema>;

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function CheckoutInner() {
  const searchParams = useSearchParams();
  const couponFromCart = searchParams.get("coupon") ?? "";
  const { user, cartItems, clearCart, showToast } = useStore();

  const [couponCode, setCouponCode] = useState(couponFromCart);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [completedOrder, setCompletedOrder] = useState<string | null>(null);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const total = Math.max(0, subtotal - discountAmount);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BillingValues>({
    resolver: zodResolver(checkoutCreateOrderSchema),
    defaultValues: {
      billingName: user?.name ?? "",
      billingEmail: user?.email ?? "",
      billingPhone: user?.phone ?? "",
      couponCode: couponFromCart,
    },
  });

  useEffect(() => {
    if (user) {
      setValue("billingName", user.name);
      setValue("billingEmail", user.email);
      if (user.phone) setValue("billingPhone", user.phone);
    }
  }, [user, setValue]);

  useEffect(() => {
    if (!couponCode || subtotal <= 0) {
      setDiscountAmount(0);
      return;
    }
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.valid) setDiscountAmount(data.discountAmount);
      })
      .catch(() => {});
  }, [couponCode, subtotal]);

  async function onSubmit(values: BillingValues) {
    setErrorMsg("");
    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          couponCode: couponCode || null,
          items: cartItems.map((i) => ({
            productId: i.productId,
            slug: i.slug,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to initiate payment.");
        return;
      }

      if (!window.Razorpay) {
        setErrorMsg("Razorpay checkout SDK is loading. Please try again in a moment.");
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: "Celebration Treasure",
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: values.billingName,
          email: values.billingEmail,
          contact: values.billingPhone,
        },
        theme: { color: "#4C0E5E" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.verified) {
            clearCart();
            setCompletedOrder(verifyData.orderNumber);
            showToast("Payment verified! Your celebration is ready to customize.");
            try {
              confetti({ particleCount: 90, spread: 75 });
            } catch {
              // ignore
            }
          } else {
            setErrorMsg(
              verifyData.error ?? "Payment signature could not be verified."
            );
          }
        },
      });
      rzp.open();
    } catch {
      setErrorMsg("Network error during checkout.");
    }
  }

  if (completedOrder) {
    return (
      <div className={styles.successCard}>
        <CheckCircleIcon className={styles.successIcon} />
        <h1>Celebration Order Confirmed!</h1>
        <p>
          Order Number: <strong>{completedOrder}</strong>
        </p>
        <p className={styles.successText}>
          Your digital celebration products have been provisioned in your dashboard. Customize names, photos, stories, and publish your unique link anytime!
        </p>
        <Link href="/dashboard?tab=celebrations" className={styles.primaryBtn}>
          Customize My Celebration Now
        </Link>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className={styles.successCard}>
        <h1>Your Cart Is Empty</h1>
        <p>Add a digital celebration product before checking out.</p>
        <Link href="/explore" className={styles.primaryBtn}>
          Browse Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <form onSubmit={handleSubmit(onSubmit)} className={styles.formCard} noValidate>
        <h1 className={styles.heading}>Billing &amp; Secure Payment</h1>
        {!user && (
          <div className={styles.loginWarning}>
            Please <Link href="/login">sign in</Link> or{" "}
            <Link href="/register">create an account</Link> so we can deliver your
            purchased digital celebrations to your dashboard.
          </div>
        )}
        {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}

        <div className={styles.field}>
          <label htmlFor="billingName" className={styles.label}>
            Full Name
          </label>
          <input
            id="billingName"
            type="text"
            className={styles.input}
            {...register("billingName")}
          />
          {errors.billingName && (
            <span className={styles.fieldError}>{errors.billingName.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="billingEmail" className={styles.label}>
            Email Address (for order receipt &amp; access)
          </label>
          <input
            id="billingEmail"
            type="email"
            className={styles.input}
            {...register("billingEmail")}
          />
          {errors.billingEmail && (
            <span className={styles.fieldError}>{errors.billingEmail.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="billingPhone" className={styles.label}>
            Phone Number
          </label>
          <input
            id="billingPhone"
            type="tel"
            className={styles.input}
            {...register("billingPhone")}
          />
          {errors.billingPhone && (
            <span className={styles.fieldError}>{errors.billingPhone.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="couponInput" className={styles.label}>
            Promo Code (Optional)
          </label>
          <input
            id="couponInput"
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="CELEBRATE20"
            className={styles.input}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !user}
          className={styles.payBtn}
        >
          {isSubmitting
            ? "Preparing Razorpay..."
            : `Pay ${formatPrice(total)} Securely with Razorpay`}
        </button>

        <div className={styles.trustRow}>
          <VerifiedUserIcon fontSize="small" />
          <span>Server-side HMAC signature verification · UPI, Cards &amp; NetBanking</span>
        </div>
      </form>

      <aside className={styles.summaryCard}>
        <h2 className={styles.summaryTitle}>Order Items ({cartItems.length})</h2>
        <div className={styles.itemsList}>
          {cartItems.map((item) => (
            <div key={item.productId} className={styles.summaryRow}>
              <span>
                {item.title} × {item.quantity}
              </span>
              <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
            </div>
          ))}
        </div>
        <div className={styles.divider} />
        <div className={styles.summaryRow}>
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        {discountAmount > 0 && (
          <div className={styles.summaryRow}>
            <span>Discount ({couponCode})</span>
            <span className={styles.discountText}>−{formatPrice(discountAmount)}</span>
          </div>
        )}
        <div className={styles.grandRow}>
          <span>Payable Total</span>
          <span>{formatPrice(total)}</span>
        </div>
      </aside>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Suspense fallback={<div>Loading checkout...</div>}>
        <CheckoutInner />
      </Suspense>
    </div>
  );
}
