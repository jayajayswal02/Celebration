"use client";

import React, { useState } from "react";
import SearchIcon from "@mui/icons-material/Search";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import VerifiedIcon from "@mui/icons-material/Verified";
import ShareIcon from "@mui/icons-material/Share";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import { FAQ_DATA } from "@/config/catalog-data";
import { useStore } from "@/components/common/StoreProvider";
import styles from "./HowItWorks.module.css";

const STEPS = [
  {
    step: "01",
    title: "Discover & Preview",
    description:
      "Browse celebrations by occasion and test every template with interactive live demo content before you buy.",
    icon: "search",
  },
  {
    step: "02",
    title: "Checkout Instantly",
    description:
      "Complete secure Razorpay checkout with instant digital delivery right to your Celebration Treasure dashboard.",
    icon: "verified",
  },
  {
    step: "03",
    title: "Personalize Everything",
    description:
      "Add couple names, love stories, photos, videos, themes, RSVPs, and custom trivia games in minutes.",
    icon: "customize",
  },
  {
    step: "04",
    title: "Publish & Celebrate",
    description:
      "Share your custom /celebrate link via WhatsApp or email and watch wishes, RSVPs, and memories roll in.",
    icon: "share",
  },
] as const;

export function HowItWorks() {
  const { showToast } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Unable to subscribe right now.", "error");
      } else {
        showToast(data.message ?? "Subscribed to Celebration Treasure updates!");
        setNewsletterEmail("");
      }
    } catch {
      showToast("Network error while subscribing.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* How It Works */}
      <section id="how-it-works" className={styles.howSection} aria-labelledby="how-it-works-heading">
        <div className="ct-container">
          <div className={styles.centerHeader}>
            <span className={styles.eyebrow}>Simple 4-Step Magic</span>
            <h2 id="how-it-works-heading" className={styles.heading}>
              How Celebration Treasure Works
            </h2>
            <p className={styles.lead}>
              Go from choosing a design to launching an unforgettable interactive celebration in under 5 minutes.
            </p>
          </div>

          <div className={styles.stepsGrid}>
            {STEPS.map((item) => (
              <div key={item.step} className={styles.stepCard}>
                <div className={styles.stepTop}>
                  <span className={styles.stepIcon}>
                    {item.icon === "search" && <SearchIcon />}
                    {item.icon === "verified" && <VerifiedIcon />}
                    {item.icon === "customize" && <AutoFixHighIcon />}
                    {item.icon === "share" && <ShareIcon />}
                  </span>
                  <span className={styles.stepNumber}>{item.step}</span>
                </div>
                <h3 className={styles.stepTitle}>{item.title}</h3>
                <p className={styles.stepDesc}>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className={styles.faqSection} aria-labelledby="faq-heading">
        <div className="ct-container">
          <div className={styles.centerHeader}>
            <span className={styles.eyebrow}>Got Questions?</span>
            <h2 id="faq-heading" className={styles.heading}>
              Frequently Asked Questions
            </h2>
          </div>

          <div className={styles.faqList}>
            {FAQ_DATA.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={faq.question}
                  className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ""}`}
                >
                  <button
                    type="button"
                    className={styles.faqButton}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    aria-expanded={isOpen}
                  >
                    <span className={styles.faqQuestion}>{faq.question}</span>
                    <ExpandMoreIcon
                      className={`${styles.faqChevron} ${
                        isOpen ? styles.faqChevronOpen : ""
                      }`}
                    />
                  </button>
                  {isOpen && <p className={styles.faqAnswer}>{faq.answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Newsletter Subscription */}
      <section className={styles.newsletterSection} aria-label="Newsletter subscription">
        <div className="ct-container">
          <div className={styles.newsletterCard}>
            <div className={styles.newsText}>
              <span className={styles.newsBadge}>
                <MailOutlineIcon fontSize="small" />
                <span>Celebration Club</span>
              </span>
              <h2 className={styles.newsTitle}>
                Get New Templates &amp; Seasonal Gift Drops
              </h2>
              <p className={styles.newsSubtitle}>
                Receive festive launch offers, romantic gift ideas, and exclusive 20% celebration coupons.
              </p>
            </div>

            <form onSubmit={handleSubscribe} className={styles.newsForm}>
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className={styles.newsInput}
              />
              <button
                type="submit"
                disabled={submitting}
                className={styles.newsBtn}
              >
                {submitting ? "Subscribing..." : "Subscribe"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
