# Celebration Treasure

**Tagline:** *Every Celebration. One Destination.*

Celebration Treasure is a full-stack digital celebration marketplace and interactive experience platform built with Next.js (App Router), TypeScript, CSS Modules, Material UI Icons, Framer Motion, Prisma ORM, Neon PostgreSQL, JWT authentication, and Razorpay Checkout.

---

## Features Implemented

- **Editorial Storefront & Homepage**: Sticky navigation with dropdown menus, hero composition with animated celebration artwork & search bar, floating benefits bar, 10-category *Explore by Occasion* showcase, promotional CTA banner, featured digital products, website templates, invitations, gifts, interactive experiences, testimonials, FAQ accordion, and newsletter signup.
- **Marketplace & Product Previews (`/explore`, `/products/[slug]`)**: Search, category & occasion filters, price range slider, sorting, pagination, wishlist, customer reviews, and an interactive **Live Product Preview** with theme switching before purchase.
- **Dynamic Customization Engine & Live Celebrations (`/dashboard/celebrations/[id]`, `/celebrate/[unique-slug]`)**: Customize titles, URLs, color themes, dates, venues, passcodes, welcome messages, countdown timers, love story timelines, gift registries, digital guestbook wishes, RSVPs, photo/video memory uploads, and interactive couple quizzes with live leaderboards.
- **Cart, Coupons & Razorpay Checkout (`/cart`, `/checkout`)**: Promo code validation (`CELEBRATE20`, `MAGIC150`), authoritative server-side pricing, Razorpay order creation, and cryptographic HMAC SHA-256 server-side signature verification.
- **Customer Dashboard (`/dashboard`) & Admin Console (`/admin`)**: Role-based access control, order history, celebration publishing/sharing, moderation, dynamic product/category/coupon creation, and platform analytics.

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` & `DIRECT_URL`: Neon PostgreSQL connection strings.
- `JWT_SECRET`: A secure 64+ character random secret for signing HttpOnly session cookies.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`: Razorpay API credentials.
- `RAZORPAY_WEBHOOK_SECRET`: Webhook verification secret (optional for local dev).
- `STORAGE_PROVIDER`: `"local"` (saves to `public/uploads`) or `"cloudinary"` with `CLOUDINARY_*` keys.
- `EMAIL_PROVIDER`: `"console"` (dev logging) or `"resend"` with `RESEND_API_KEY`.

### 3. Initialize Database & Seed Sample Data

```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

Seeded demo accounts (created by `prisma/seed.ts`):
- **Customer:** `priya@celebrationtreasure.com` / `Celebrate@2026`
- **Admin:** `admin@celebrationtreasure.com` / `Admin@Treasure2026`
- **Promo Codes:** `CELEBRATE20` (20% off up to ₹500) and `MAGIC150` (₹150 off orders ₹999+)

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
