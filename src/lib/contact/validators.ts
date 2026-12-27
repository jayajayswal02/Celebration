import { z } from "zod";

export const INQUIRY_CATEGORIES = [
  "General Inquiry",
  "Order & Delivery Support",
  "Celebration Website Help",
  "Digital Invitations & Gifts",
  "Games & Multiplayer Support",
  "Billing & Refunds",
  "Corporate & College Events",
  "Partnership & Feedback",
] as const;

export const contactInquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(100, "Name is too long"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(140)
    .toLowerCase(),
  category: z
    .string()
    .trim()
    .min(2, "Please select an inquiry category")
    .max(100),
  orderId: z
    .string()
    .trim()
    .max(60, "Order ID is too long")
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters about your inquiry")
    .max(3000, "Message must be under 3000 characters"),
  // Spam honeypot field — real users leave this empty
  website: z.string().max(200).optional().or(z.literal("")),
});

export type ContactInquiryValues = z.infer<typeof contactInquirySchema>;
