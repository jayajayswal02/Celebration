import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { reviewCreateSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to post a customer review." },
      { status: 401 }
    );
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`review:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submissions." }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is required to save new reviews." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review input" },
        { status: 400 }
      );
    }

    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId: parsed.data.productId,
        order: { userId: user.id, status: "PAID" },
      },
    });

    const review = await prisma.review.create({
      data: {
        productId: parsed.data.productId,
        userId: user.id,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment,
        isVerifiedPurchase: Boolean(purchased),
      },
    });

    const stats = await prisma.review.aggregate({
      where: { productId: parsed.data.productId, isApproved: true },
      _avg: { rating: true },
      _count: { id: true },
    });

    await prisma.product.update({
      where: { id: parsed.data.productId },
      data: {
        ratingAvg: Number((stats._avg.rating ?? 5).toFixed(2)),
        reviewCount: stats._count.id,
      },
    });

    return NextResponse.json({
      review: {
        id: review.id,
        authorName: user.name,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        isVerifiedPurchase: review.isVerifiedPurchase,
        createdAt: review.createdAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save review." },
      { status: 500 }
    );
  }
}
