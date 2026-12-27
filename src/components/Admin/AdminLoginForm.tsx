"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import styles from "./AdminLoginForm.module.css";

export function AdminLoginForm({ dbConfigured }: { dbConfigured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <Image
            src="/images/brand/celebration-treasure-logo.png"
            alt="Celebration Treasure"
            width={54}
            height={54}
            className={styles.logo}
          />
          <div>
            <span className={styles.eyebrow}>Secure Administrator Portal</span>
            <h1 className={styles.title}>Celebration Treasure Admin</h1>
          </div>
        </div>

        {!dbConfigured && (
          <div className={styles.warnBox}>
            Database is not configured yet. Add your Neon PostgreSQL <code>DATABASE_URL</code> in <code>.env</code>, run <code>npm run db:push</code> and <code>npm run db:seed</code>, then sign in here.
          </div>
        )}

        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>Administrator Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@celebrationtreasure.com"
              className={styles.input}
            />
          </label>

          <div className={styles.field}>
            <label htmlFor="admin-password" className={styles.label}>
              Password
            </label>
            <div className={styles.passwordWrap}>
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className={styles.passwordInput}
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <VisibilityOffRoundedIcon fontSize="small" />
                ) : (
                  <VisibilityRoundedIcon fontSize="small" />
                )}
              </button>
            </div>
          </div>

          <button type="submit" disabled={busy} className={styles.submitBtn}>
            <LockOutlinedIcon fontSize="small" />
            <span>{busy ? "Verifying..." : "Sign In to Admin Dashboard"}</span>
          </button>
        </form>

        <div className={styles.footer}>
          <Link href="/" className={styles.backLink}>
            <ArrowBackRoundedIcon fontSize="small" />
            <span>Return</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
