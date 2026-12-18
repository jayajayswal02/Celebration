import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRazorpayClient } from "@/lib/razorpay";
import { checkoutCreateOrderSchema } from "@/lib/validators";

interface CartLineInput {
  productId: string;
  slug?: string;
  quantity: number;
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`checkout:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many checkout requests" }, { status: 429 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before checking out." },
      { status: 401 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database connection required to create an order." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      items?: CartLineInput[];
      billingName?: string;
      billingEmail?: string;
      billingPhone?: string;
      couponCode?: string | null;
    };

    const parsedBilling = checkoutCreateOrderSchema.safeParse(body);
    if (!parsedBilling.success) {
      return NextResponse.json(
        { error: parsedBilling.error.issues[0]?.message ?? "Invalid billing details" },
        { status: 400 }
      );
    }

    const requestedItems = Array.isArray(body.items) ? body.items : [];
    if (requestedItems.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    // Never trust client prices — fetch authoritative prices from PostgreSQL
    const dbProducts = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { id: { in: requestedItems.map((i) => i.productId) } },
          { slug: { in: requestedItems.map((i) => i.slug ?? "").filter(Boolean) } },
        ],
      },
    });

    if (dbProducts.length === 0) {
      return NextResponse.json(
        { error: "Selected products could not be verified in the catalog." },
        { status: 400 }
      );
    }

    let subtotal = 0;
    const orderLines: Array<{
      productId: string;
      productTitle: string;
      unitPrice: number;
      quantity: number;
      totalPrice: number;
    }> = [];

    for (const reqItem of requestedItems) {
      const prod = dbProducts.find(
        (p) => p.id === reqItem.productId || (reqItem.slug && p.slug === reqItem.slug)
      );
      if (!prod) continue;
      const qty = Math.max(1, Math.min(20, Number(reqItem.quantity) || 1));
      const unitPrice = prod.discountPrice ?? prod.price;
      const totalPrice = unitPrice * qty;
      subtotal += totalPrice;
      orderLines.push({
        productId: prod.id,
        productTitle: prod.title,
        unitPrice,
        quantity: qty,
        totalPrice,
      });
    }

    if (orderLines.length === 0) {
      return NextResponse.json({ error: "No valid items to purchase." }, { status: 400 });
    }

    // Server-side coupon calculation
    let discountAmount = 0;
    let couponId: string | null = null;
    if (parsedBilling.data.couponCode) {
      const code = parsedBilling.data.couponCode.toUpperCase();
      const coupon = await prisma.coupon.findUnique({ where: { code } });
      if (coupon && coupon.isActive && subtotal >= coupon.minOrderAmount) {
        const now = new Date();
        const notExpired = !coupon.expiresAt || coupon.expiresAt > now;
        const underLimit = !coupon.usageLimit || coupon.usedCount < coupon.usageLimit;
        if (notExpired && underLimit) {
          couponId = coupon.id;
          discountAmount =
            coupon.discountType === "PERCENT"
              ? Math.round((subtotal * coupon.discountValue) / 100)
              : coupon.discountValue;
          if (coupon.maxDiscount) {
            discountAmount = Math.min(discountAmount, coupon.maxDiscount);
          }
          discountAmount = Math.min(subtotal, discountAmount);
        }
      }
    }

    const totalAmount = Math.max(1, subtotal - discountAmount);
    const orderNumber = `CT-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return NextResponse.json(
        {
          error:
            "Razorpay keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to process payments.",
        },
        { status: 503 }
      );
    }

    const rzpOrder = await razorpay.orders.create({
      amount: totalAmount * 100, // paise
      currency: "INR",
      receipt: orderNumber,
      notes: {
        userId: user.id,
        orderNumber,
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: user.id,
        couponId,
        subtotal,
        discountAmount,
        taxAmount: 0,
        totalAmount,
        currency: "INR",
        status: "PENDING",
        billingName: parsedBilling.data.billingName,
        billingEmail: parsedBilling.data.billingEmail,
        billingPhone: parsedBilling.data.billingPhone,
        items: {
          create: orderLines,
        },
        payments: {
          create: {
            userId: user.id,
            provider: "RAZORPAY",
            razorpayOrderId: rzpOrder.id,
            amount: totalAmount,
            currency: "INR",
            status: "CREATED",
          },
        },
      },
    });

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amountPaise: totalAmount * 100,
      currency: "INR",
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Checkout create-order error:", err);
    return NextResponse.json(
      { error: "Failed to initiate payment order." },
      { status: 500 }
    );
  }
}
