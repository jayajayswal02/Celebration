import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    await requireAdmin();
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }
    const body = (await request.json()) as {
      isActive?: boolean;
      isFeatured?: boolean;
      price?: number;
      discountPrice?: number | null;
    };

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(typeof body.isFeatured === "boolean" ? { isFeatured: body.isFeatured } : {}),
        ...(typeof body.price === "number" ? { price: body.price } : {}),
        ...(body.discountPrice !== undefined ? { discountPrice: body.discountPrice } : {}),
      },
    });
    return NextResponse.json({ product });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    await requireAdmin();
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({ archived: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to archive product" }, { status: 500 });
  }
}
