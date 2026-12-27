"use client";

import React, { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ConfirmationNumberRoundedIcon from "@mui/icons-material/ConfirmationNumberRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import InstagramIcon from "@mui/icons-material/Instagram";
import MarkEmailReadRoundedIcon from "@mui/icons-material/MarkEmailReadRounded";
import PhoneInTalkRoundedIcon from "@mui/icons-material/PhoneInTalkRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import YouTubeIcon from "@mui/icons-material/YouTube";
import {
  contactInquirySchema,
  INQUIRY_CATEGORIES,
  type ContactInquiryValues,
} from "@/lib/contact/validators";
import styles from "./ContactPage.module.css";

export interface ContactInfoData {
  siteName: string;
  supportEmail: string;
  supportPhone: string;
  workingHours: string;
  whatsappUrl: string | null;
  instagramUrl: string | null;
  pinterestUrl: string | null;
  youtubeUrl: string | null;
}

export interface ContactFaqItem {
  question: string;
  answer: string;
}

interface Props {
  contactInfo: ContactInfoData;
  faqs: ContactFaqItem[];
}

const SUPPORT_STEPS = [
  {
    step: "STEP 01",
    title: "Share Your Message",
    text: "Fill out the quick form with your question, occasion details, or optional Order ID.",
    icon: SendRoundedIcon,
  },
  {
    step: "STEP 02",
    title: "Instant Ticket Created",
    text: "Receive a unique tracking ticket number and an immediate acknowledgment email.",
    icon: ConfirmationNumberRoundedIcon,
  },
  {
    step: "STEP 03",
    title: "Dedicated Specialist Review",
    text: "Our celebration support team reviews your request and assigns the right specialist.",
    icon: SupportAgentRoundedIcon,
  },
  {
    step: "STEP 04",
    title: "Swift Resolution",
    text: "Get a helpful reply straight to your inbox so your celebration stays stress-free.",
    icon: CheckCircleRoundedIcon,
  },
] as const;

export function ContactPageClient({ contactInfo, faqs }: Props) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketNumber: string;
    email: string;
  } | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInquiryValues>({
    resolver: zodResolver(contactInquirySchema),
    defaultValues: {
      fullName: "",
      email: "",
      category: INQUIRY_CATEGORIES[0],
      orderId: "",
      message: "",
      website: "",
    },
  });

  const messageValue = watch("message") ?? "";

  async function onSubmit(values: ContactInquiryValues) {
    setServerError(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as {
        ticketNumber?: string;
        error?: string;
      };

      if (!response.ok || !payload.ticketNumber) {
        setServerError(
          payload.error ?? "Unable to send your message right now. Please try again."
        );
        return;
      }

      setSubmittedTicket({
        ticketNumber: payload.ticketNumber,
        email: values.email,
      });
      setCopiedTicket(false);
    } catch {
      setServerError("Network error while sending your message. Please try again.");
    }
  }

  async function copyTicketNumber() {
    if (!submittedTicket) return;
    try {
      await navigator.clipboard.writeText(submittedTicket.ticketNumber);
      setCopiedTicket(true);
    } catch {
      setCopiedTicket(false);
    }
  }

  function handleSendAnother() {
    setSubmittedTicket(null);
    setServerError(null);
    setCopiedTicket(false);
    reset({
      fullName: "",
      email: "",
      category: INQUIRY_CATEGORIES[0],
      orderId: "",
      message: "",
      website: "",
    });
  }

  const phoneHref = `tel:${contactInfo.supportPhone.replace(/[^\d+]/g, "")}`;
  const hasAnySocial = Boolean(
    contactInfo.whatsappUrl || contactInfo.instagramUrl || contactInfo.youtubeUrl
  );

  return (
    <div className={styles.page}>
      {/* 1. Hero Section with Animated 3D Balloons, Hearts, Envelopes & Gift */}
      <section className={styles.hero}>
        <div className={`ct-container ${styles.heroInner}`}>
          <motion.div
            className={styles.heroCopy}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className={styles.eyebrow}>
              <AutoAwesomeRoundedIcon className={styles.eyebrowIcon} />
              {contactInfo.siteName} Support
            </span>
            <h1 className={styles.heroTitle}>
              We&apos;d Love to{" "}
              <span className={styles.heroTitleAccent}>Hear From You!</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Planning a wedding website, customizing a surprise gift, troubleshooting a
              game room, or checking an order? Our warm support team is here to make every
              milestone effortless.
            </p>
            <div className={styles.heroActions}>
              <a href="#contact-form" className={styles.heroPrimaryBtn}>
                <SendRoundedIcon fontSize="small" />
                Send a Message
              </a>
              <a href="#faq" className={styles.heroSecondaryBtn}>
                Browse FAQs
              </a>
            </div>
            <div className={styles.heroTrustRow}>
              <span className={styles.heroTrustItem}>
                <BoltRoundedIcon className={styles.heroTrustIcon} />
                Ticket generated instantly
              </span>
              <span className={styles.heroTrustItem}>
                <MarkEmailReadRoundedIcon className={styles.heroTrustIcon} />
                Email confirmation sent
              </span>
              <span className={styles.heroTrustItem}>
                <VerifiedUserRoundedIcon className={styles.heroTrustIcon} />
                Safe &amp; private support
              </span>
            </div>
          </motion.div>

          <motion.div
            className={styles.heroStage}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          >
            <div className={styles.stageGlow} />

            {/* 3D Balloons */}
            <motion.div
              className={`${styles.balloon} ${styles.balloonPrimary}`}
              animate={{ y: [0, -14, 0], rotate: [-2, 3, -2] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className={styles.balloonString} />
            </motion.div>

            <motion.div
              className={`${styles.balloon} ${styles.balloonGold}`}
              animate={{ y: [0, -10, 0], rotate: [2, -3, 2] }}
              transition={{ duration: 5.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            >
              <span className={styles.balloonString} />
            </motion.div>

            <motion.div
              className={`${styles.balloon} ${styles.balloonPink}`}
              animate={{ y: [0, -16, 0], rotate: [3, -2, 3] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
            >
              <span className={styles.balloonString} />
            </motion.div>

            {/* Floating Hearts & Sparkles */}
            <motion.div
              className={`${styles.floatingBadge} ${styles.heartOne}`}
              animate={{ y: [0, -10, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <FavoriteRoundedIcon fontSize="small" />
            </motion.div>

            <motion.div
              className={`${styles.floatingBadge} ${styles.heartTwo}`}
              animate={{ y: [0, -8, 0], rotate: [-8, 8, -8] }}
              transition={{ duration: 4.1, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            >
              <FavoriteRoundedIcon fontSize="small" />
            </motion.div>

            <motion.div
              className={`${styles.floatingBadge} ${styles.sparkleOne}`}
              animate={{ y: [0, -12, 0], rotate: [0, 12, 0] }}
              transition={{ duration: 3.9, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
            >
              <AutoAwesomeRoundedIcon fontSize="small" />
            </motion.div>

            {/* 3D Sealed Envelope */}
            <motion.div
              className={styles.envelopeWrap}
              animate={{ y: [0, -7, 0], rotate: [-4, -1, -4] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className={styles.envelopeFlap} />
              <div className={styles.envelopeSeal}>
                <FavoriteRoundedIcon fontSize="small" />
              </div>
            </motion.div>

            {/* 3D Gift Box with Gold Ribbon */}
            <motion.div
              className={styles.giftWrap}
              animate={{ y: [0, -8, 0], rotate: [2, 0, 2] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            >
              <div className={styles.giftBow}>
                <span className={styles.giftBowLoopLeft} />
                <span className={styles.giftBowLoopRight} />
              </div>
              <div className={styles.giftLid} />
              <div className={styles.giftBody} />
            </motion.div>

            <span className={styles.stageCaption}>Real Humans · Replies Within 24h</span>
          </motion.div>
        </div>
      </section>

      {/* 2. Contact Information Cards */}
      <section className={styles.infoSection} aria-label="Contact details">
        <div className={`ct-container ${styles.infoGrid}`}>
          <motion.article
            className={styles.infoCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
          >
            <div className={styles.infoIconWrap}>
              <EmailRoundedIcon />
            </div>
            <h2 className={styles.infoTitle}>Email Support</h2>
            <a
              href={`mailto:${contactInfo.supportEmail}`}
              className={`${styles.infoValue} ${styles.infoLink}`}
            >
              {contactInfo.supportEmail}
            </a>
            <p className={styles.infoMeta}>
              Best for order inquiries, custom themes, and detailed requests.
            </p>
          </motion.article>

          <motion.article
            className={styles.infoCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.06 }}
          >
            <div className={`${styles.infoIconWrap} ${styles.infoIconPink}`}>
              <PhoneInTalkRoundedIcon />
            </div>
            <h2 className={styles.infoTitle}>Customer Support</h2>
            <a href={phoneHref} className={`${styles.infoValue} ${styles.infoLink}`}>
              {contactInfo.supportPhone}
            </a>
            <p className={styles.infoMeta}>
              Friendly guidance for invitations, celebrations, and gift delivery.
            </p>
          </motion.article>

          <motion.article
            className={styles.infoCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.12 }}
          >
            <div className={`${styles.infoIconWrap} ${styles.infoIconGold}`}>
              <AccessTimeRoundedIcon />
            </div>
            <h2 className={styles.infoTitle}>Working Hours</h2>
            <p className={styles.infoValue}>{contactInfo.workingHours}</p>
            <p className={styles.infoMeta}>
              Priority coverage for same-day birthday and wedding launches.
            </p>
          </motion.article>

          <motion.article
            className={styles.infoCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.18 }}
          >
            <div className={`${styles.infoIconWrap} ${styles.infoIconGreen}`}>
              <BoltRoundedIcon />
            </div>
            <h2 className={styles.infoTitle}>Quick Assistance</h2>
            <a href="#contact-form" className={`${styles.infoValue} ${styles.infoLink}`}>
              Avg. reply under 24 hrs
            </a>
            <p className={styles.infoMeta}>
              Submit the form below to receive a trackable support ticket immediately.
            </p>
          </motion.article>
        </div>
      </section>

      {/* 3. Contact Form Section */}
      <section id="contact-form" className={styles.formSection}>
        <div className={`ct-container ${styles.formLayout}`}>
          <motion.div
            className={styles.formAside}
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <div>
              <span className={styles.sectionEyebrow}>Send Us a Note</span>
              <h2 className={styles.sectionHeading}>
                Every Question Deserves a Celebration-Worthy Reply
              </h2>
              <p className={styles.sectionText}>
                Share as much detail as you like. If your message is about an existing
                purchase, include your Order ID so our team can pull up your celebration
                right away.
              </p>
            </div>

            <div className={styles.assuranceCard}>
              <h3 className={styles.assuranceTitle}>What happens when you reach out</h3>
              <ul className={styles.assuranceList}>
                <li className={styles.assuranceItem}>
                  <CheckCircleRoundedIcon className={styles.assuranceIcon} />
                  <span>
                    A unique support ticket number is generated and saved securely.
                  </span>
                </li>
                <li className={styles.assuranceItem}>
                  <CheckCircleRoundedIcon className={styles.assuranceIcon} />
                  <span>
                    An acknowledgment email is sent straight to your inbox.
                  </span>
                </li>
                <li className={styles.assuranceItem}>
                  <CheckCircleRoundedIcon className={styles.assuranceIcon} />
                  <span>
                    Our admin team receives an instant alert and assigns your inquiry.
                  </span>
                </li>
                <li className={styles.assuranceItem}>
                  <CheckCircleRoundedIcon className={styles.assuranceIcon} />
                  <span>
                    Direct replies are sent back to the email address you provide.
                  </span>
                </li>
              </ul>
            </div>
          </motion.div>

          <motion.div
            className={styles.formCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.08 }}
          >
            <AnimatePresence mode="wait">
              {submittedTicket ? (
                <motion.div
                  key="success"
                  className={styles.successCard}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className={styles.successIconWrap}>
                    <CheckCircleRoundedIcon fontSize="large" />
                  </div>
                  <h3 className={styles.successTitle}>Message Received!</h3>
                  <p className={styles.successText}>
                    Thank you for contacting {contactInfo.siteName}. We&apos;ve sent an
                    acknowledgment email to <strong>{submittedTicket.email}</strong> and
                    our support team has been notified.
                  </p>
                  <div className={styles.ticketBox}>
                    <div>
                      <div className={styles.ticketLabel}>Your Ticket Number</div>
                      <div className={styles.ticketValue}>
                        {submittedTicket.ticketNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() => void copyTicketNumber()}
                    >
                      <ContentCopyRoundedIcon fontSize="inherit" />
                      {copiedTicket ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={handleSendAnother}
                  >
                    Send Another Message
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  className={styles.form}
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {serverError && (
                    <div className={styles.serverError} role="alert">
                      {serverError}
                    </div>
                  )}

                  {/* Hidden spam honeypot */}
                  <div className={styles.honeypot} aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      {...register("website")}
                    />
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.field}>
                      <label htmlFor="contact-fullName" className={styles.label}>
                        Full Name *
                      </label>
                      <input
                        id="contact-fullName"
                        type="text"
                        placeholder="e.g. Aarav Sharma"
                        className={`${styles.input} ${errors.fullName ? styles.inputError : ""}`}
                        aria-invalid={Boolean(errors.fullName)}
                        {...register("fullName")}
                      />
                      {errors.fullName && (
                        <span className={styles.errorText}>{errors.fullName.message}</span>
                      )}
                    </div>

                    <div className={styles.field}>
                      <label htmlFor="contact-email" className={styles.label}>
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        placeholder="you@example.com"
                        className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
                        aria-invalid={Boolean(errors.email)}
                        {...register("email")}
                      />
                      {errors.email && (
                        <span className={styles.errorText}>{errors.email.message}</span>
                      )}
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.field}>
                      <label htmlFor="contact-category" className={styles.label}>
                        Subject / Inquiry Category *
                      </label>
                      <select
                        id="contact-category"
                        className={`${styles.select} ${errors.category ? styles.inputError : ""}`}
                        aria-invalid={Boolean(errors.category)}
                        {...register("category")}
                      >
                        {INQUIRY_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                      {errors.category && (
                        <span className={styles.errorText}>{errors.category.message}</span>
                      )}
                    </div>

                    <div className={styles.field}>
                      <label htmlFor="contact-orderId" className={styles.label}>
                        <span>Order ID</span>
                        <span className={styles.optionalTag}>Optional</span>
                      </label>
                      <input
                        id="contact-orderId"
                        type="text"
                        placeholder="e.g. CT-ORD-1024"
                        className={`${styles.input} ${errors.orderId ? styles.inputError : ""}`}
                        aria-invalid={Boolean(errors.orderId)}
                        {...register("orderId")}
                      />
                      {errors.orderId && (
                        <span className={styles.errorText}>{errors.orderId.message}</span>
                      )}
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="contact-message" className={styles.label}>
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      placeholder="Tell us how we can help with your celebration, order, gift, or interactive experience..."
                      className={`${styles.textarea} ${errors.message ? styles.inputError : ""}`}
                      aria-invalid={Boolean(errors.message)}
                      {...register("message")}
                    />
                    <div className={styles.fieldFooter}>
                      {errors.message ? (
                        <span className={styles.errorText}>{errors.message.message}</span>
                      ) : (
                        <span />
                      )}
                      <span className={styles.charCount}>
                        {messageValue.length} / 3000
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={styles.submitBtn}
                    disabled={isSubmitting}
                  >
                    <SendRoundedIcon fontSize="small" />
                    {isSubmitting ? "Sending Message..." : "Send Message"}
                  </button>

                  <p className={styles.privacyNote}>
                    Your inquiry is protected by spam filtering and stored securely only to
                    respond to your request.
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* 4. Customer Support Process Section */}
      <section className={styles.processSection}>
        <div className="ct-container">
          <div className={styles.centeredHeader}>
            <span className={styles.sectionEyebrow}>How We Help</span>
            <h2 className={styles.sectionHeading}>Simple, Transparent Support Process</h2>
            <p className={styles.sectionText}>
              From your first message to final resolution, every inquiry is tracked with
              care so nothing slips through the cracks.
            </p>
          </div>

          <div className={styles.processGrid}>
            {SUPPORT_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.article
                  key={item.step}
                  className={styles.processCard}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                >
                  <span className={styles.stepNumber}>{item.step}</span>
                  <div className={styles.processIcon}>
                    <Icon fontSize="small" />
                  </div>
                  <h3 className={styles.processTitle}>{item.title}</h3>
                  <p className={styles.processText}>{item.text}</p>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Expandable FAQ Section */}
      <section id="faq" className={styles.faqSection}>
        <div className="ct-container">
          <div className={styles.centeredHeader}>
            <span className={styles.sectionEyebrow}>Helpful Answers</span>
            <h2 className={styles.sectionHeading}>Frequently Asked Questions</h2>
            <p className={styles.sectionText}>
              Quick answers to the questions couples, hosts, and gift-givers ask most.
            </p>
          </div>

          <div className={styles.faqList}>
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={`${faq.question}-${idx}`}
                  className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ""}`}
                >
                  <button
                    type="button"
                    className={styles.faqButton}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    <ExpandMoreRoundedIcon
                      className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ""}`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="answer"
                        className={styles.faqAnswerWrap}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className={styles.faqAnswer}>{faq.answer}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. WhatsApp & Social Media Connect Strip */}
      {hasAnySocial && (
        <section className={styles.socialSection}>
          <div className="ct-container">
            <motion.div
              className={styles.socialCard}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
            >
              <div className={styles.socialCopy}>
                <h2 className={styles.socialTitle}>Prefer a Faster Chat or Inspiration?</h2>
                <p className={styles.socialText}>
                  Connect directly with {contactInfo.siteName} using our verified support
                  and social channels for quick questions, launch updates, and celebration
                  ideas.
                </p>
              </div>
              <div className={styles.socialButtons}>
                {contactInfo.whatsappUrl && (
                  <a
                    href={contactInfo.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.whatsappBtn}
                  >
                    <WhatsAppIcon fontSize="small" />
                    Chat on WhatsApp
                  </a>
                )}
                {contactInfo.instagramUrl && (
                  <a
                    href={contactInfo.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLinkBtn}
                  >
                    <InstagramIcon fontSize="small" />
                    Instagram
                  </a>
                )}
                {contactInfo.youtubeUrl && (
                  <a
                    href={contactInfo.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLinkBtn}
                  >
                    <YouTubeIcon fontSize="small" />
                    YouTube
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        </section>
      )}
    </div>
  );
}
