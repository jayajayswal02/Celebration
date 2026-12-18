import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,18}$/, "Please enter a valid phone number")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(100),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const cartMutationSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(2).max(30).toUpperCase(),
});

export const checkoutCreateOrderSchema = z.object({
  billingName: z.string().trim().min(2, "Full name is required").max(100),
  billingEmail: z.string().trim().email("Valid billing email is required"),
  billingPhone: z.string().trim().min(7, "Phone number is required").max(20),
  couponCode: z.string().trim().max(30).optional().nullable(),
});

export const razorpayVerifySchema = z.object({
  orderId: z.string().uuid(),
  razorpayOrderId: z.string().min(3),
  razorpayPaymentId: z.string().min(3),
  razorpaySignature: z.string().min(10),
});

export const celebrationUpdateSchema = z.object({
  title: z.string().trim().min(2).max(140),
  themeKey: z.string().trim().min(2).max(50),
  uniqueSlug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens")
    .optional(),
  eventDate: z.string().optional().nullable(),
  venue: z.string().trim().max(200).optional().nullable(),
  passcode: z.string().trim().max(30).optional().nullable(),
  isPublic: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  customData: z.record(z.unknown()),
});

export const wishCreateSchema = z.object({
  authorName: z.string().trim().min(2).max(80),
  authorEmail: z.string().trim().email().optional().or(z.literal("")),
  message: z.string().trim().min(3, "Please write a heartfelt wish").max(800),
  cardTheme: z.string().trim().max(40).optional(),
});

export const rsvpCreateSchema = z.object({
  guestName: z.string().trim().min(2).max(80),
  guestEmail: z.string().trim().email(),
  guestPhone: z.string().trim().max(20).optional().or(z.literal("")),
  attendingStatus: z.enum(["ATTENDING", "DECLINED", "MAYBE"]),
  guestCount: z.number().int().min(1).max(15).default(1),
  dietaryNotes: z.string().trim().max(240).optional().or(z.literal("")),
  message: z.string().trim().max(400).optional().or(z.literal("")),
});

export const reviewCreateSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(5).max(1000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
});

export const adminProductSchema = z.object({
  title: z.string().trim().min(3).max(140),
  slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9-]+$/),
  shortDescription: z.string().trim().min(10).max(260),
  description: z.string().trim().min(20).max(4000),
  price: z.number().int().min(49),
  discountPrice: z.number().int().min(0).optional().nullable(),
  categoryId: z.string().uuid(),
  templateId: z.string().uuid().optional().nullable(),
  badge: z.string().trim().max(32).optional().nullable(),
  imageUrl: z.string().trim().min(1),
  features: z.array(z.string().trim().min(1)).min(1),
  tags: z.array(z.string().trim().min(1)).default([]),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).optional().nullable(),
  shortTagline: z.string().trim().max(120).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  isOccasion: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().min(3).max(30).toUpperCase(),
  description: z.string().trim().max(200).optional().nullable(),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.number().int().min(1),
  minOrderAmount: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(0).optional().nullable(),
  usageLimit: z.number().int().min(1).optional().nullable(),
  isActive: z.boolean().default(true),
});
