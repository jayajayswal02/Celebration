import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { applyCouponSchema } from "@/lib/validators";

const BUILTIN_PROMOS: Record<
  string,
  {
    code: string;
    discountType: "PERCENT" | "FIXED";
    discountValue: number;
    minOrderAmount: number;
    maxDiscount: number | null;
    description: string;
  }
> = {
  CELEBRATE20: {
    code: "CELEBRATE20",
    discountType: "PERCENT",
    discountValue: 20,
    minOrderAmount: 499,
    maxDiscount: 500,
    description: "20% off your celebration order (up to ₹500)",
  },
  MAGIC150: {
    code: "MAGIC150",
    discountType: "FIXED",
    discountValue: 150,
    minOrderAmount: 999,
    maxDiscount: null,
    description: "Flat ₹150 off on orders above ₹999",
  },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = applyCouponSchema.safeParse(body);
    const subtotal = Math.max(0, Number(body.subtotal ?? 0));

    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid coupon code." }, { status: 400 });
    }

    const code = parsed.data.code;
    let coupon = BUILTIN_PROMOS[code] ?? null;

    if (isDatabaseConfigured()) {
      try {
        const dbCoupon = await prisma.coupon.findUnique({ where: { code } });
        if (dbCoupon) {
          const now = new Date();
          if (
            !dbCoupon.isActive ||
            (dbCoupon.expiresAt && dbCoupon.expiresAt < now) ||
            (dbCoupon.usageLimit && dbCoupon.usedCount >= dbCoupon.usageLimit)
          ) {
            return NextResponse.json(
              { error: "This coupon code has expired or reached its usage limit." },
              { status: 400 }
            );
          }
          coupon = {
            code: dbCoupon.code,
            discountType: dbCoupon.discountType,
            discountValue: dbCoupon.discountValue,
            minOrderAmount: dbCoupon.minOrderAmount,
            maxDiscount: dbCoupon.maxDiscount,
            description: dbCoupon.description ?? "",
          };
        }
      } catch {
        // fallback to built-in promo check
      }
    }

    if (!coupon) {
      return NextResponse.json(
        { error: "Coupon code not found. Try CELEBRATE20 or MAGIC150." },
        { status: 404 }
      );
    }

    if (subtotal < coupon.minOrderAmount) {
      return NextResponse.json(
        {
          error: `Minimum order of ₹${coupon.minOrderAmount} required for code ${coupon.code}.`,
        },
        { status: 400 }
      );
    }

    let discountAmount =
      coupon.discountType === "PERCENT"
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;

    if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
      discountAmount = coupon.maxDiscount;
    }
    discountAmount = Math.min(subtotal, discountAmount);

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      discountAmount,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to validate coupon." },
      { status: 500 }
    );
  }
}
