import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid identifier");

export const adminProductFullSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(140),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  shortDescription: z.string().trim().min(5, "Short description is required").max(260),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(6000),
  price: z.coerce.number().int().min(0, "Price cannot be negative"),
  discountPrice: z.coerce.number().int().min(0).nullable().optional(),
  currency: z.string().trim().min(3).max(6).default("INR"),
  categoryId: z.string().uuid("Select a valid category"),
  templateId: z.string().uuid().nullable().optional(),
  badge: z.string().trim().max(32).nullable().optional(),
  imageUrl: z.string().trim().min(1, "Primary image is required"),
  galleryImages: z.array(z.string().trim().min(1)).optional(),
  features: z.array(z.string().trim().min(1)).min(1, "Add at least one feature"),
  tags: z.array(z.string().trim().min(1)).default([]),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const adminProductPatchSchema = adminProductFullSchema.partial();

export const adminCategoryFullSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  description: z.string().trim().max(500).nullable().optional(),
  shortTagline: z.string().trim().max(140).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  iconName: z.string().trim().max(60).nullable().optional(),
  parentId: z.string().uuid().nullable().optional(),
  isOccasion: z.boolean().default(false),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().default(0),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});

export const adminTemplateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  type: z.enum(["WEBSITE", "INVITATION", "GIFT", "EXPERIENCE"]),
  componentKey: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1000).nullable().optional(),
  previewImageUrl: z.string().trim().max(500).nullable().optional(),
  demoData: z.record(z.unknown()).default({}),
  supportedThemes: z.array(z.record(z.unknown())).default([]),
  isActive: z.boolean().default(true),
});

export const adminCelebrationPatchSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  themeKey: z.string().trim().min(2).max(60).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "FLAGGED"]).optional(),
  isPublic: z.boolean().optional(),
  occasionType: z.string().trim().max(60).optional(),
  venue: z.string().trim().max(240).nullable().optional(),
  customData: z.record(z.unknown()).optional(),
});

export const adminGiftCardSchema = z.object({
  code: z.string().trim().min(4).max(32).toUpperCase(),
  initialBalance: z.coerce.number().int().min(50),
  currentBalance: z.coerce.number().int().min(0).optional(),
  currency: z.string().trim().min(3).max(6).default("INR"),
  recipientName: z.string().trim().min(2).max(100),
  recipientEmail: z.string().trim().email().toLowerCase(),
  senderName: z.string().trim().max(100).nullable().optional(),
  message: z.string().trim().max(500).nullable().optional(),
  themeKey: z.string().trim().max(40).default("royal-gold"),
  status: z.enum(["ACTIVE", "REDEEMED", "EXPIRED", "DISABLED"]).default("ACTIVE"),
  expiresAt: z.string().nullable().optional(),
});

export const adminGameItemSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(140),
  category: z.enum([
    "ROMANTIC",
    "COUPLE",
    "KIDS",
    "OFFICE",
    "COLLEGE",
    "PARTY",
    "CREATIVE",
    "BIRTHDAY",
    "WEDDING",
    "FESTIVAL",
  ]),
  description: z.string().trim().min(5).max(2000),
  price: z.coerce.number().int().min(0).default(0),
  discountPrice: z.coerce.number().int().min(0).nullable().optional(),
  isMultiplayer: z.boolean().default(false),
  maxPlayers: z.coerce.number().int().min(1).max(100).default(1),
  config: z.record(z.unknown()).default({}),
  rewards: z.array(z.unknown()).default([]),
  leaderboard: z.array(z.unknown()).default([]),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const adminTournamentSchema = z.object({
  gameId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(3).max(140),
  category: z.enum([
    "ROMANTIC",
    "COUPLE",
    "KIDS",
    "OFFICE",
    "COLLEGE",
    "PARTY",
    "CREATIVE",
    "BIRTHDAY",
    "WEDDING",
    "FESTIVAL",
  ]),
  entryFee: z.coerce.number().int().min(0).default(0),
  prizePool: z.string().trim().min(2).max(120),
  maxTeams: z.coerce.number().int().min(2).max(500).default(16),
  registeredCount: z.coerce.number().int().min(0).default(0),
  status: z.enum(["UPCOMING", "LIVE", "COMPLETED", "CANCELLED"]).default("UPCOMING"),
  startsAt: z.string().nullable().optional(),
});

export const adminOrderPatchSchema = z.object({
  status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"]),
});

export const adminRefundSchema = z.object({
  reason: z.string().trim().min(3, "Please specify a refund reason").max(300),
  amount: z.coerce.number().int().min(1).optional(),
});

export const adminCouponFullSchema = z.object({
  code: z.string().trim().min(3).max(32).toUpperCase(),
  description: z.string().trim().max(240).nullable().optional(),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.coerce.number().int().min(1),
  minOrderAmount: z.coerce.number().int().min(0).default(0),
  maxDiscount: z.coerce.number().int().min(0).nullable().optional(),
  usageLimit: z.coerce.number().int().min(1).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const adminReviewPatchSchema = z.object({
  isApproved: z.boolean(),
});

export const adminCmsSchema = z.object({
  type: z.enum([
    "HERO",
    "BANNER",
    "FEATURED_PRODUCT",
    "FEATURED_GAME",
    "OCCASION_HIGHLIGHT",
    "TESTIMONIAL",
    "FAQ",
    "BLOG",
    "FOOTER",
  ]),
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(160).nullable().optional(),
  subtitle: z.string().trim().max(320).nullable().optional(),
  content: z.string().trim().max(8000).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaUrl: z.string().trim().max(400).nullable().optional(),
  metadata: z.record(z.unknown()).default({}),
  displayOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const adminEventInquirySchema = z.object({
  type: z.enum(["CORPORATE", "COLLEGE"]),
  organization: z.string().trim().min(2).max(160),
  contactName: z.string().trim().min(2).max(100),
  contactEmail: z.string().trim().email().toLowerCase(),
  contactPhone: z.string().trim().max(24).nullable().optional(),
  eventTitle: z.string().trim().min(2).max(160),
  packageName: z.string().trim().max(120).nullable().optional(),
  guestCount: z.coerce.number().int().min(1).default(50),
  budget: z.coerce.number().int().min(0).default(0),
  eventDate: z.string().nullable().optional(),
  status: z
    .enum(["NEW", "CONTACTED", "PROPOSAL_SENT", "CONFIRMED", "COMPLETED", "CANCELLED"])
    .default("NEW"),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const adminTicketSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerEmail: z.string().trim().email().toLowerCase(),
  category: z.string().trim().min(2).max(100).optional(),
  orderId: z.string().trim().max(60).nullable().optional(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(5).max(3000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).default("OPEN"),
  assignedToId: z.string().uuid().nullable().optional(),
  assignedToName: z.string().trim().max(100).nullable().optional(),
  adminNotes: z.string().trim().max(2000).nullable().optional(),
});

export const adminTicketReplySchema = z.object({
  message: z.string().trim().min(3, "Reply message cannot be empty").max(3000),
  nextStatus: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
});

export const adminCustomerPatchSchema = z.object({
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(24).nullable().optional(),
});

export const adminStaffCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(24).nullable().optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Z]/, "Password needs at least one uppercase letter")
    .regex(/[0-9]/, "Password needs at least one number"),
  role: z.enum(["ADMIN", "MODERATOR"]),
});

export const adminStaffPatchSchema = z.object({
  role: z.enum(["ADMIN", "MODERATOR", "CUSTOMER"]).optional(),
  isActive: z.boolean().optional(),
});

export const adminSettingsUpdateSchema = z.object({
  settings: z.record(z.unknown()),
});
