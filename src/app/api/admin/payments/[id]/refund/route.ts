import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminRefundSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";
import { getRazorpayClient } from "@/lib/razorpay";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = adminRefundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid refund request" },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!payment) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }
    if (payment.status !== "CAPTURED" && payment.status !== "AUTHORIZED") {
      return NextResponse.json(
        { error: `Payment in status ${payment.status} is not eligible for refund.` },
        { status: 400 }
      );
    }

    const refundAmount = parsed.data.amount ?? payment.amount;
    if (refundAmount > payment.amount) {
      return NextResponse.json(
        { error: "Refund amount cannot exceed original captured payment amount." },
        { status: 400 }
      );
    }

    // Attempt live Razorpay refund when configured and paymentId exists
    let gatewayRefundId: string | null = null;
    const razorpay = getRazorpayClient();
    if (razorpay && payment.razorpayPaymentId) {
      const rzpRefund = await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: refundAmount * 100,
        notes: { reason: parsed.data.reason, adminId: admin.id },
      });
      gatewayRefundId = rzpRefund.id ?? null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const pay = await tx.payment.update({
        where: { id },
        data: {
          status: "REFUNDED",
          rawPayload: {
            refundReason: parsed.data.reason,
            refundAmount,
            refundedBy: admin.id,
            gatewayRefundId,
            refundedAt: new Date().toISOString(),
          },
        },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: "REFUNDED" },
      });
      return pay;
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_PAYMENT_REFUNDED",
      entityType: "Payment",
      entityId: id,
      metadata: {
        orderId: payment.orderId,
        refundAmount,
        reason: parsed.data.reason,
        gatewayRefundId,
      },
      request,
    });

    return NextResponse.json({
      payment: updated,
      gatewayRefunded: Boolean(gatewayRefundId),
    });
  } catch (err) {
    return handlePrismaError(err, "Failed to process refund.");
  }
}
