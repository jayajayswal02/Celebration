"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerSchema } from "@/lib/validators";
import { useStore } from "@/components/common/StoreProvider";
import styles from "@/components/Auth/AuthPages.module.css";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { setUser, showToast } = useStore();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterValues) {
    setServerError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Unable to create account.");
        return;
      }
      setUser(data.user);
      showToast("Account created! Welcome to Celebration Treasure.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Network error during registration.");
    }
  }

  return (
    <section className={styles.authSection}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>Join Celebration Treasure</span>
          <h1 className={styles.title}>Create Your Account</h1>
          <p className={styles.subtitle}>
            Start designing personalized digital celebrations in minutes.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          {serverError && <div className={styles.alertError}>{serverError}</div>}

          <div className={styles.field}>
            <label htmlFor="name" className={styles.label}>
              Full Name
            </label>
            <input id="name" type="text" className={styles.input} {...register("name")} />
            {errors.name && <span className={styles.error}>{errors.name.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email Address
            </label>
            <input id="email" type="email" className={styles.input} {...register("email")} />
            {errors.email && <span className={styles.error}>{errors.email.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="phone" className={styles.label}>
              Phone Number (Optional)
            </label>
            <input id="phone" type="tel" className={styles.input} {...register("phone")} />
            {errors.phone && <span className={styles.error}>{errors.phone.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Password (8+ chars, 1 uppercase, 1 number)
            </label>
            <input
              id="password"
              type="password"
              className={styles.input}
              {...register("password")}
            />
            {errors.password && (
              <span className={styles.error}>{errors.password.message}</span>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className={styles.submitBtn}>
            {isSubmitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className={styles.linksRow}>
          <span>Already have an account?</span>
          <Link href="/login">Sign In</Link>
        </div>
      </div>
    </section>
  );
}
