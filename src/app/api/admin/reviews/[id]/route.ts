import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminReviewPatchSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

async function recalcProductRating(productId: string) {
  const agg = await prisma.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: { id: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      ratingAvg: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 5.0,
      reviewCount: agg._count.id,
    },
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request);
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminReviewPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review update." }, { status: 400 });
    }
    const review = await prisma.review.update({
      where: { id },
      data: { isApproved: parsed.data.isApproved },
    });
    await recalcProductRating(review.productId);
    await writeAuditLog({
      userId: admin.id,
      action: parsed.data.isApproved ? "ADMIN_REVIEW_APPROVED" : "ADMIN_REVIEW_HIDDEN",
      entityType: "Review",
      entityId: id,
      request,
    });
    return NextResponse.json({ review });
  } catch (err) {
    return handlePrismaError(err, "Failed to moderate review.");
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;
  try {
    const deleted = await prisma.review.delete({ where: { id } });
    await recalcProductRating(deleted.productId);
    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_REVIEW_DELETED",
      entityType: "Review",
      entityId: id,
      request,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete review.");
  }
}
