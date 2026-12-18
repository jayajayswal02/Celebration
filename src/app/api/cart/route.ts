import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { cartMutationSchema } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ items: [] });
  }

  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                category: { select: { name: true } },
                images: { orderBy: { displayOrder: "asc" } },
              },
            },
          },
        },
      },
    });

    const items =
      cart?.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        slug: item.product.slug,
        title: item.product.title,
        imageUrl:
          item.product.images[0]?.url ?? "/images/products/wedding-website.svg",
        unitPrice: item.product.discountPrice ?? item.product.price,
        originalPrice: item.product.price,
        quantity: item.quantity,
        categoryName: item.product.category.name,
      })) ?? [];

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  try {
    const body = await request.json();
    const parsed = cartMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid cart payload" }, { status: 400 });
    }

    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    await prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: parsed.data.productId,
        },
      },
      update: { quantity: { increment: parsed.data.quantity } },
      create: {
        cartId: cart.id,
        productId: parsed.data.productId,
        quantity: parsed.data.quantity,
      },
    });

    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  try {
    const body = await request.json();
    const productId = String(body.productId ?? "");
    const quantity = Number(body.quantity ?? 1);
    const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (!cart || !productId) return NextResponse.json({ persisted: false });

    if (quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, productId },
      });
    } else {
      await prisma.cartItem.updateMany({
        where: { cartId: cart.id, productId },
        data: { quantity: Math.min(20, quantity) },
      });
    }
    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  const productId = request.nextUrl.searchParams.get("productId");
  const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
  if (!cart) return NextResponse.json({ persisted: false });

  if (productId) {
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId },
    });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  return NextResponse.json({ persisted: true });
}
