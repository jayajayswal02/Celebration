import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ productIds: [] });
  }

  try {
    const items = await prisma.wishlist.findMany({
      where: { userId: user.id },
      select: { productId: true },
    });
    return NextResponse.json({ productIds: items.map((i) => i.productId) });
  } catch {
    return NextResponse.json({ productIds: [] });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  try {
    const body = (await request.json()) as { productId?: string };
    const productId = body.productId;
    if (!productId) {
      return NextResponse.json({ error: "Missing productId" }, { status: 400 });
    }

    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_productId: { userId: user.id, productId },
      },
    });

    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }

    await prisma.wishlist.create({
      data: { userId: user.id, productId },
    });
    return NextResponse.json({ saved: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}
