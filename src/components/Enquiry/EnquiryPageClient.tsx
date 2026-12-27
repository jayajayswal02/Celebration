"use client";

import React from "react";
import { motion } from "framer-motion";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CelebrationRoundedIcon from "@mui/icons-material/CelebrationRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import InstagramIcon from "@mui/icons-material/Instagram";
import PhoneInTalkRoundedIcon from "@mui/icons-material/PhoneInTalkRounded";
import RequestQuoteRoundedIcon from "@mui/icons-material/RequestQuoteRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import YouTubeIcon from "@mui/icons-material/YouTube";
import { ENQUIRY_FOR_OPTIONS } from "@/lib/enquiry/validators";
import { EnquiryForm } from "./EnquiryForm";
import styles from "./EnquiryPage.module.css";

export interface EnquiryContactInfo {
  siteName: string;
  supportEmail: string;
  supportPhone: string;
  workingHours: string;
  whatsappUrl: string | null;
  instagramUrl: string | null;
  pinterestUrl: string | null;
  youtubeUrl: string | null;
}

interface Props {
  contactInfo: EnquiryContactInfo;
}

export function EnquiryPageClient({ contactInfo }: Props) {
  const phoneHref = `tel:${contactInfo.supportPhone.replace(/[^\d+]/g, "")}`;

  return (
    <div className={styles.page}>
      {/* 2. Two-Column Layout: Enquiry Form + Contact Information */}
      <section id="enquiry-form" className={styles.mainSection}>
        <div className={`ct-container ${styles.mainGrid}`}>
          <motion.div
            className={styles.formCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.5 }}
          >
            <div className={styles.formHeader}>
              <span className={styles.formEyebrow}>Project Enquiry Form</span>
              <h2 className={styles.formTitle}>Share Your Celebration Vision</h2>
            </div>

            <EnquiryForm />
          </motion.div>

          {/* Right Column: Contact Information */}
          <motion.aside
            className={styles.sidebar}
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.08 }}
          >
            <div className={styles.infoCard}>
              <h3 className={styles.sidebarTitle}>Contact Information</h3>
              <div className={styles.contactList}>
                <div className={styles.contactItem}>
                  <div className={styles.contactIcon}>
                    <EmailRoundedIcon fontSize="small" />
                  </div>
                  <div>
                    <span className={styles.contactMetaLabel}>Email</span>
                    <a
                      href={`mailto:${contactInfo.supportEmail}`}
                      className={`${styles.contactMetaValue} ${styles.contactLink}`}
                    >
                      {contactInfo.supportEmail}
                    </a>
                  </div>
                </div>

                <div className={styles.contactItem}>
                  <div className={`${styles.contactIcon} ${styles.contactIconPink}`}>
                    <PhoneInTalkRoundedIcon fontSize="small" />
                  </div>
                  <div>
                    <span className={styles.contactMetaLabel}>Phone / Call</span>
                    <a
                      href={phoneHref}
                      className={`${styles.contactMetaValue} ${styles.contactLink}`}
                    >
                      {contactInfo.supportPhone}
                    </a>
                  </div>
                </div>

                <div className={styles.contactItem}>
                  <div className={`${styles.contactIcon} ${styles.contactIconGold}`}>
                    <AccessTimeRoundedIcon fontSize="small" />
                  </div>
                  <div>
                    <span className={styles.contactMetaLabel}>Working Hours</span>
                    <span className={styles.contactMetaValue}>
                      {contactInfo.workingHours}
                    </span>
                  </div>
                </div>
              </div>

              {(contactInfo.whatsappUrl ||
                contactInfo.instagramUrl ||
                contactInfo.youtubeUrl) && (
                <div className={styles.channelRow}>
                  {contactInfo.whatsappUrl && (
                    <a
                      href={contactInfo.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.whatsappBtn}
                    >
                      <WhatsAppIcon fontSize="small" />
                      WhatsApp
                    </a>
                  )}
                  {contactInfo.instagramUrl && (
                    <a
                      href={contactInfo.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.socialBtn}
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
                      className={styles.socialBtn}
                    >
                      <YouTubeIcon fontSize="small" />
                      YouTube
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className={styles.servicesCard}>
              <h3 className={styles.sidebarTitle}>What You Can Enquire For</h3>
              <div className={styles.chipGrid}>
                {ENQUIRY_FOR_OPTIONS.map((item) => (
                  <span key={item} className={styles.serviceChip}>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className={styles.promiseCard}>
              <h3 className={styles.promiseTitle}>Why Enquire With Us?</h3>
              <ul className={styles.promiseList}>
                <li className={styles.promiseItem}>
                  <CheckCircleRoundedIcon className={styles.promiseIcon} />
                  <span>Unique enquiry reference number generated instantly.</span>
                </li>
                <li className={styles.promiseItem}>
                  <CheckCircleRoundedIcon className={styles.promiseIcon} />
                  <span>Transparent custom quotations sent directly to your inbox.</span>
                </li>
                <li className={styles.promiseItem}>
                  <CheckCircleRoundedIcon className={styles.promiseIcon} />
                  <span>Dedicated creative coordinator from concept to launch.</span>
                </li>
                <li className={styles.promiseItem}>
                  <CheckCircleRoundedIcon className={styles.promiseIcon} />
                  <span>Seamless conversion from approved quote to live order.</span>
                </li>
              </ul>
            </div>
          </motion.aside>
        </div>
      </section>
    </div>
  );
}
