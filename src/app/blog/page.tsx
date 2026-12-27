import type { Metadata } from "next";
import { BlogSection } from "@/components/Blog/BlogSection";
import styles from "./BlogPage.module.css";

export const metadata: Metadata = {
  title: "Blog & Celebration Ideas",
  description:
    "Explore birthday ideas, wedding website guides, anniversary keepsakes, Valentine's Day surprises, digital gifts, and stress-free celebration tips.",
  openGraph: {
    title: "Celebration Treasure Blog — Ideas, Guides & Inspiration",
    description:
      "Read guides for birthdays, weddings, anniversaries, Valentine's Day, digital gifts, and joyful hosting.",
    images: ["/images/blog/wedding-ideas.jpg"],
  },
};

export default function BlogPage() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={`ct-container ${styles.heroInner}`}>
          <span className={styles.eyebrow}>Celebration Journal</span>
          <h1 className={styles.title}>Blog &amp; Celebration Ideas</h1>
          <p className={styles.subtitle}>
            Fresh inspiration for birthdays, weddings, anniversaries, Valentine&apos;s Week,
            meaningful digital gifts, and effortless event planning.
          </p>
        </div>
      </div>
      <BlogSection standalone />
    </div>
  );
}
