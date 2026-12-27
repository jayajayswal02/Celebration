import type { EnquiryContactInfo } from "@/components/Enquiry/EnquiryPageClient";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function readStringSetting(map: Record<string, unknown>, key: string): string | null {
  const raw = map[key];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeExternalUrl(value: string | null): string | null {
  if (!value) return null;
  return /^https?:\/\//i.test(value) ? value : null;
}

function buildWhatsappUrl(phoneOrNumber: string | null): string | null {
  if (!phoneOrNumber) return null;
  const digits = phoneOrNumber.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const text = encodeURIComponent(
    "Hi Celebration Treasure! I'd like to enquire about a customized celebration experience."
  );
  return `https://wa.me/${digits}?text=${text}`;
}

export async function loadEnquiryContactInfo(): Promise<EnquiryContactInfo> {
  const settingsMap: Record<string, unknown> = {};

  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.siteSetting.findMany({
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
      });
      for (const row of rows) {
        settingsMap[row.key] = row.value;
      }
    } catch (err) {
      console.error(
        "[enquiry-contact-info] Failed to load settings:",
        err instanceof Error ? err.message : err
      );
    }
  }

  const supportPhone =
    readStringSetting(settingsMap, "supportPhone") ?? "+91 9876543210";
  const whatsappSource =
    readStringSetting(settingsMap, "whatsappNumber") ?? supportPhone;

  return {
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
}
