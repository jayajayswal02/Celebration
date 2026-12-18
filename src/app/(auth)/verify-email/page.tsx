"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import styles from "@/components/Auth/AuthPages.module.css";

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
      .then(({ ok, data }) => {
        if (ok) {
          setStatus("ok");
          setMessage(`Email (${data.email}) verified! You are all set.`);
        } else {
          setStatus("error");
          setMessage(data.error ?? "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error while verifying email.");
      });
  }, [token]);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.eyebrow}>Email Verification</span>
        <h1 className={styles.title}>
          {status === "ok" ? "Email Verified" : status === "error" ? "Verification Issue" : "Verifying..."}
        </h1>
      </div>
      <div className={status === "error" ? styles.alertError : styles.alertSuccess}>
        {message}
      </div>
      <div className={styles.linksRow}>
        <Link href="/dashboard">Go to Dashboard</Link>
        <Link href="/explore">Explore Marketplace</Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <section className={styles.authSection}>
      <Suspense fallback={<div className={styles.card}>Checking verification...</div>}>
        <VerifyEmailInner />
      </Suspense>
    </section>
  );
}
