import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { SAMPLE_DEMO_CUSTOM_DATA } from "@/config/catalog-data";
import { getCurrentUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { sendTransactionalEmail } from "@/lib/email";
import { slugify } from "@/lib/format";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { razorpayVerifySchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = razorpayVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload" },
        { status: 400 }
      );
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      parsed.data;

    // IDOR protection: verify order ownership
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: user.id },
      include: {
        items: {
          include: {
            product: { include: { category: true } },
            celebration: true,
          },
        },
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const payment = order.payments.find(
      (p) => p.razorpayOrderId === razorpayOrderId
    );
    if (!payment) {
      return NextResponse.json(
        { error: "Payment record mismatch" },
        { status: 400 }
      );
    }

    // Server-side cryptographic HMAC verification — never trust client success alone
    const isValid = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "FAILED" },
      });
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    if (order.status === "PAID") {
      return NextResponse.json({
        verified: true,
        orderNumber: order.orderNumber,
      });
    }

    // Atomically mark payment captured, order paid, clear cart, and provision celebrations
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          razorpayPaymentId,
          razorpaySignature,
          status: "CAPTURED",
          verifiedAt: new Date(),
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: "PAID" },
      });

      if (order.couponId) {
        await tx.coupon.update({
          where: { id: order.couponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: item.quantity } },
        });

        if (!item.celebration) {
          const uniqueSlug = `${slugify(item.productTitle).slice(0, 28)}-${crypto
            .randomBytes(3)
            .toString("hex")}`;
          await tx.celebration.create({
            data: {
              uniqueSlug,
              userId: user.id,
              orderItemId: item.id,
              productId: item.productId,
              templateId: item.product.templateId,
              title: `${user.name}'s ${item.productTitle}`,
              occasionType: item.product.category.name,
              themeKey: "royal-lavender",
              status: "DRAFT",
              customData: {
                ...SAMPLE_DEMO_CUSTOM_DATA,
                headline: `${user.name}'s Celebration`,
                senderName: user.name,
              },
            },
          });
        }
      }

      const cart = await tx.cart.findUnique({ where: { userId: user.id } });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }

      await tx.notification.create({
        data: {
          userId: user.id,
          title: `Order ${order.orderNumber} Confirmed!`,
          message:
            "Your digital celebration products are ready in your dashboard to customize and publish.",
          type: "ORDER",
          linkUrl: "/dashboard?tab=celebrations",
        },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "PAYMENT_VERIFIED",
          entityType: "Order",
          entityId: order.id,
          metadata: { razorpayOrderId, razorpayPaymentId },
        },
      });
    });

    await sendTransactionalEmail({
      to: order.billingEmail,
      subject: `Order Confirmed: ${order.orderNumber} — Celebration Treasure`,
      html: `<p>Thank you, ${order.billingName}!</p><p>Your order <strong>${order.orderNumber}</strong> is confirmed. Visit your dashboard to customize and publish your digital celebrations.</p>`,
    });

    return NextResponse.json({
      verified: true,
      orderNumber: order.orderNumber,
    });
  } catch (err) {
    console.error("Verify payment error:", err);
    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
