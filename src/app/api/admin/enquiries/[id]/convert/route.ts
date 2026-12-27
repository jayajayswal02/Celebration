import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import {
  adminEnquiryConvertSchema,
  type EnquiryHistoryEntry,
} from "@/lib/enquiry/validators";
import { formatPrice } from "@/lib/format";
import { prisma } from "@/lib/prisma";

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CT-ORD-${year}-${code}`;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;
  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = adminEnquiryConvertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid conversion details." },
        { status: 400 }
      );
    }

    const existing = await prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }

    if (existing.convertedOrderId) {
      return NextResponse.json(
        {
          error: `This enquiry was already converted to order ${existing.convertedOrderNum ?? ""}.`,
        },
        { status: 409 }
      );
    }

    // Resolve target product for OrderItem
    let product = parsed.data.productId
      ? await prisma.product.findUnique({
          where: { id: parsed.data.productId },
          select: { id: true, title: true },
        })
      : null;

    if (!product) {
      product = await prisma.product.findFirst({
        where: { isActive: true },
        select: { id: true, title: true },
        orderBy: { createdAt: "asc" },
      });
    }

    if (!product) {
      return NextResponse.json(
        { error: "At least one active product is required in catalog to create an order." },
        { status: 400 }
      );
    }

    // Find or create customer user record for the order
    let customer = await prisma.user.findUnique({
      where: { email: existing.email },
      select: { id: true },
    });

    if (!customer) {
      const customerRole = await prisma.role.upsert({
        where: { name: "CUSTOMER" },
        update: {},
        create: { name: "CUSTOMER", description: "Standard customer account" },
      });
      const randomPassword = crypto.randomBytes(18).toString("hex");
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      customer = await prisma.user.create({
        data: {
          email: existing.email,
          name: existing.fullName,
          phone: existing.mobileNumber,
          passwordHash,
          roleId: customerRole.id,
          isActive: true,
        },
        select: { id: true },
      });
    }

    const subtotal = parsed.data.amount;
    const taxAmount = Math.round((subtotal * parsed.data.taxPercent) / 100);
    const totalAmount = subtotal + taxAmount;
    const orderNumber = generateOrderNumber();

    const existingHistory = Array.isArray(existing.history)
      ? (existing.history as unknown as EnquiryHistoryEntry[])
      : [];
    const nextHistory: EnquiryHistoryEntry[] = [
      ...existingHistory,
      {
        id: `evt_${Date.now()}_cv`,
        action: "Converted to Order",
        actor: admin.name,
        timestamp: new Date().toISOString(),
        detail: `Order ${orderNumber} · ${formatPrice(totalAmount)} (Pending Payment)`,
      },
    ];

    const [order, updatedEnquiry] = await prisma.$transaction([
      prisma.order.create({
        data: {
          orderNumber,
          userId: customer.id,
          subtotal,
          discountAmount: 0,
          taxAmount,
          totalAmount,
          currency: "INR",
          status: "PENDING",
          billingName: existing.fullName,
          billingEmail: existing.email,
          billingPhone: existing.mobileNumber,
          items: {
            create: {
              productId: product.id,
              productTitle: `${existing.occasion} Celebration`,
              unitPrice: subtotal,
              quantity: 1,
              totalPrice: subtotal,
            },
          },
        },
      }),
      prisma.enquiry.update({
        where: { id },
        data: {
          status: "CONVERTED",
          convertedOrderNum: orderNumber,
          assignedToId: existing.assignedToId ?? admin.id,
          assignedToName: existing.assignedToName ?? admin.name,
          history: nextHistory as unknown as Prisma.InputJsonValue,
        },
      }),
    ]);

    const finalEnquiry = await prisma.enquiry.update({
      where: { id },
      data: { convertedOrderId: order.id },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_ENQUIRY_CONVERTED",
      entityType: "Enquiry",
      entityId: id,
      metadata: {
        enquiryNumber: existing.enquiryNumber,
        orderId: order.id,
        orderNumber,
        totalAmount,
      },
      request,
    });

    return NextResponse.json(
      {
        order,
        enquiry: finalEnquiry ?? updatedEnquiry,
      },
      { status: 201 }
    );
  } catch (err) {
    return handlePrismaError(err, "Failed to convert enquiry to order.");
  }
}
