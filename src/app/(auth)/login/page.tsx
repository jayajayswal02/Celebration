"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema } from "@/lib/validators";
import { useStore } from "@/components/common/StoreProvider";
import styles from "@/components/Auth/AuthPages.module.css";

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { setUser, showToast } = useStore();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Unable to sign in");
        return;
      }
      setUser(data.user);
      showToast(`Welcome back, ${data.user.name}!`);
      router.push(data.user.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setServerError("Network error while signing in.");
    }
  }

  return (
    <section className={styles.authSection}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>Welcome Back</span>
          <h1 className={styles.title}>Sign In to Your Account</h1>
          <p className={styles.subtitle}>
            Manage your celebration websites, orders, wishes, and guestbooks.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          {serverError && <div className={styles.alertError}>{serverError}</div>}

          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={styles.input}
              {...register("email")}
            />
            {errors.email && (
              <span className={styles.error}>{errors.email.message}</span>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className={styles.input}
              {...register("password")}
            />
            {errors.password && (
              <span className={styles.error}>{errors.password.message}</span>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className={styles.submitBtn}>
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className={styles.linksRow}>
          <Link href="/forgot-password">Forgot password?</Link>
          <span>
            New here? <Link href="/register">Create account</Link>
          </span>
        </div>

        <div className={styles.demoHint}>
          <strong>Seeded Accounts (after running db:seed):</strong>
          <br />
          Customer: priya@celebrationtreasure.com / Celebrate@2026
          <br />
          Admin: admin@celebrationtreasure.com / Admin@Treasure2026
        </div>
      </div>
    </section>
  );
}
