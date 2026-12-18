import type { Metadata } from "next";
import Link from "next/link";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import FavoriteIcon from "@mui/icons-material/Favorite";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import styles from "./About.module.css";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how Celebration Treasure transforms weddings, birthdays, anniversaries, and romantic milestones into interactive digital keepsakes.",
};

export default function AboutPage() {
  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Our Story</span>
        <h1 className={styles.title}>Every Celebration. One Destination.</h1>
        <p className={styles.lead}>
          Celebration Treasure was born from a simple belief: life&apos;s happiest milestones deserve more than disposable links or generic paper cards. We build living digital keepsakes where invitations, love stories, games, wishes, and shared memories live together forever.
        </p>
        <div className={styles.ctaRow}>
          <Link href="/explore" className={styles.primaryBtn}>
            Explore Marketplace
          </Link>
          <Link href="/celebrate/aarav-ananya-wedding" className={styles.secondaryBtn}>
            Experience a Live Demo
          </Link>
        </div>
      </section>

      <section className={styles.pillars}>
        <article className={styles.card}>
          <AutoAwesomeIcon className={styles.icon} />
          <h2>Interactive by Design</h2>
          <p>
            Every template comes alive with live countdowns, RSVP tracking, playable couple quizzes, and confetti-filled wish walls.
          </p>
        </article>
        <article className={styles.card}>
          <FavoriteIcon className={styles.icon} />
          <h2>Crafted with Romance</h2>
          <p>
            Soft blush and royal lavender palettes paired with golden accents and editorial serif typography make every page feel bespoke.
          </p>
        </article>
        <article className={styles.card}>
          <VerifiedUserIcon className={styles.icon} />
          <h2>Private &amp; Secure</h2>
          <p>
            Protected checkouts via Razorpay, encrypted sessions, and optional celebration passcodes keep your personal memories safe.
          </p>
        </article>
      </section>
    </div>
  );
}
