import Link from "next/link";
import styles from "./NotFound.module.css";

export default function NotFoundPage() {
  return (
    <section className={styles.section}>
      <div className={styles.card}>
        <span className={styles.eyebrow}>404 — Page Not Found</span>
        <h1 className={styles.title}>We Couldn&apos;t Find That Celebration</h1>
        <p className={styles.desc}>
          The link you followed may have moved or been unpublished by its host.
        </p>
        <div className={styles.actions}>
          <Link href="/" className={styles.primaryBtn}>
            Back to Home
          </Link>
          <Link href="/explore" className={styles.secondaryBtn}>
            Explore Celebrations
          </Link>
        </div>
      </div>
    </section>
  );
}
