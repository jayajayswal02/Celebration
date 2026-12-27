import type { Metadata } from "next";
import {
  ContactPageClient,
  type ContactFaqItem,
  type ContactInfoData,
} from "@/components/Contact/ContactPageClient";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach the Celebration Treasure support team for help with celebration websites, digital invitations, romantic gifts, interactive games, and orders.",
};

const DEFAULT_FAQS: ContactFaqItem[] = [
  {
    question: "How quickly will I receive a reply to my inquiry?",
    answer:
      "Every submitted message gets an instant tracking ticket number and confirmation email. Our support team responds within 24 business hours — and even sooner for urgent wedding or birthday launches.",
  },
  {
    question: "Where can I find my Order ID to include in the form?",
    answer:
      "Your Order ID appears in your purchase confirmation email and order receipt. Including it is optional, but it helps our team look up your digital celebration or invitation immediately.",
  },
  {
    question: "Can I customize a celebration website or invitation after purchase?",
    answer:
      "Yes! Reach out via the form above under 'Celebration Website Help' or 'Digital Invitations & Gifts' if you need help updating photos, event schedules, themes, or guest RSVP settings.",
  },
  {
    question: "How do I get help with a multiplayer party game room?",
    answer:
      "Select 'Games & Multiplayer Support' in the inquiry category and mention the game name and room code (if active). Most interactive games also work offline or solo with instant replay.",
  },
  {
    question: "What is your policy for billing issues or refunds?",
    answer:
      "Select 'Billing & Refunds' so your ticket is flagged as high priority. Our billing team will review the transaction and follow up directly with next steps via email.",
  },
  {
    question: "Do you handle bulk corporate or college event celebrations?",
    answer:
      "Absolutely! Choose 'Corporate & College Events' and share your estimated date, audience size, and preferred games or templates so we can craft a tailored package.",
  },
];

function readStringSetting(map: Record<string, unknown>, key: string): string | null {
  const raw = map[key];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeExternalUrl(value: string | null): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return null;
}

function buildWhatsappUrl(phoneOrNumber: string | null): string | null {
  if (!phoneOrNumber) return null;
  const digits = phoneOrNumber.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const message = encodeURIComponent(
    "Hi Celebration Treasure team, I'd love some help with my celebration!"
  );
  return `https://wa.me/${digits}?text=${message}`;
}

export default async function ContactPage() {
  const settingsMap: Record<string, unknown> = {};
  let dbFaqs: ContactFaqItem[] = [];

  if (isDatabaseConfigured()) {
    try {
      const [settingRows, faqRows] = await Promise.all([
        prisma.siteSetting.findMany({
          where: {
            key: {
              in: [
                "siteName",
                "supportEmail",
                "supportPhone",
                "workingHours",
                "whatsappNumber",
                "instagramUrl",
                "pinterestUrl",
                "youtubeUrl",
              ],
            },
          },
        }),
        prisma.cmsItem.findMany({
          where: { type: "FAQ", isActive: true },
          orderBy: { displayOrder: "asc" },
          select: { title: true, content: true, subtitle: true },
        }),
      ]);

      for (const row of settingRows) {
        settingsMap[row.key] = row.value;
      }

      dbFaqs = faqRows
        .map((row) => ({
          question: row.title.trim(),
          answer: (row.content ?? row.subtitle ?? "").trim(),
        }))
        .filter((item) => item.question.length > 0 && item.answer.length > 0);
    } catch (err) {
      console.error(
        "[contact-page] Failed to load settings/FAQs:",
        err instanceof Error ? err.message : err
      );
    }
  }

  const supportPhone =
    readStringSetting(settingsMap, "supportPhone") ?? "+91 9876543210";
  const whatsappSource =
    readStringSetting(settingsMap, "whatsappNumber") ?? supportPhone;

  const contactInfo: ContactInfoData = {
    siteName: readStringSetting(settingsMap, "siteName") ?? "Celebration Treasure",
    supportEmail:
      readStringSetting(settingsMap, "supportEmail") ??
      "hello@celebrationtreasure.com",
    supportPhone,
    workingHours:
      readStringSetting(settingsMap, "workingHours") ??
      "Mon – Sat · 9:00 AM – 8:00 PM IST",
    whatsappUrl: buildWhatsappUrl(whatsappSource),
    instagramUrl: normalizeExternalUrl(readStringSetting(settingsMap, "instagramUrl")),
    pinterestUrl: normalizeExternalUrl(readStringSetting(settingsMap, "pinterestUrl")),
    youtubeUrl: normalizeExternalUrl(readStringSetting(settingsMap, "youtubeUrl")),
  };

  return (
    <ContactPageClient
      contactInfo={contactInfo}
      faqs={dbFaqs.length > 0 ? dbFaqs : DEFAULT_FAQS}
    />
  );
}
