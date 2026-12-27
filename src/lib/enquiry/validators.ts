import { z } from "zod";

export const ENQUIRY_FOR_OPTIONS = [
  "Birthday Website",
  "Wedding Website",
  "Anniversary Website",
  "Engagement Website",
  "Digital Invitation",
  "Digital Gift / eCard",
  "Gift Card Package",
  "Interactive Party Game",
  "Customized Celebration Experience",
] as const;

export const ENQUIRY_OCCASIONS = [
  "Birthday",
  "Wedding",
  "Anniversary",
  "Engagement",
  "Valentine's Day",
  "Farewell",
  "Baby Shower",
  "Graduation",
  "Festival Celebration",
  "Corporate Event",
  "Other",
] as const;

export const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "IN_DISCUSSION",
  "QUOTATION_SENT",
  "CONVERTED",
  "REJECTED",
  "CLOSED",
] as const;

export type EnquiryStatusValue = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatusValue, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  IN_DISCUSSION: "In Discussion",
  QUOTATION_SENT: "Quotation Sent",
  CONVERTED: "Converted",
  REJECTED: "Rejected",
  CLOSED: "Closed",
};

export interface EnquiryHistoryEntry {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
  detail?: string;
}

export const enquirySubmissionSchema = z.object({
  name: z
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
  number: z
    .string()
    .trim()
    .regex(/^[+\d\s\-()]{8,20}$/, "Please enter a valid mobile number"),
  occasion: z.enum(ENQUIRY_OCCASIONS, {
    errorMap: () => ({ message: "Please select an occasion" }),
  }),
}).strict();

export type EnquirySubmissionValues = z.infer<typeof enquirySubmissionSchema>;

export const adminEnquiryPatchSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  assignedToId: z.string().uuid().nullable().optional(),
  assignedToName: z.string().trim().max(100).nullable().optional(),
  internalNotes: z.string().trim().max(4000).nullable().optional(),
});

export const adminEnquiryQuotationSchema = z.object({
  amount: z.coerce.number().int().min(1, "Quotation amount must be greater than 0").max(10000000),
  message: z
    .string()
    .trim()
    .min(10, "Please include quotation details (at least 10 characters)")
    .max(4000),
  validUntil: z.string().trim().max(40).optional().or(z.literal("")),
});

export const adminEnquiryConvertSchema = z.object({
  amount: z.coerce.number().int().min(0, "Amount cannot be negative").max(10000000),
  productId: z.string().uuid().optional().or(z.literal("")),
  taxPercent: z.coerce.number().min(0).max(50).default(0),
});
