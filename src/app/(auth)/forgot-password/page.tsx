"use client";

import React, { useState } from "react";
import Link from "next/link";
import styles from "@/components/Auth/AuthPages.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to send reset link");
      } else {
        setMessage(data.message);
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.authSection}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>Account Recovery</span>
          <h1 className={styles.title}>Forgot Password?</h1>
          <p className={styles.subtitle}>
            Enter your email address to receive a password reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.alertError}>{error}</div>}
          {message && <div className={styles.alertSuccess}>{message}</div>}

          <div className={styles.field}>
            <label htmlFor="reset-email" className={styles.label}>
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={styles.input}
            />
          </div>

          <button type="submit" disabled={loading} className={styles.submitBtn}>
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className={styles.linksRow}>
          <Link href="/login">Back to Sign In</Link>
          <Link href="/register">Create Account</Link>
        </div>
      </div>
    </section>
  );
}
