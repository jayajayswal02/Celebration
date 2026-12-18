import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const rawBody = await request.text();

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ received: true });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id: string;
            order_id: string;
            status: string;
          };
        };
      };
    };

    const paymentEntity = event.payload?.payment?.entity;
    if (event.event === "payment.captured" && paymentEntity) {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: paymentEntity.order_id },
        data: {
          razorpayPaymentId: paymentEntity.id,
          status: "CAPTURED",
          verifiedAt: new Date(),
        },
      });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
