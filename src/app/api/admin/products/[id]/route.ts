import { NextRequest, NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi, writeAuditLog } from "@/lib/admin/auth";
import { adminProductPatchSchema } from "@/lib/admin/validators";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { response } = await requireAdminApi(request);
  if (response) return response;
  const { id } = await context.params;
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        template: true,
        images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
      },
    });
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err) {
    return handlePrismaError(err, "Failed to load product.");
  }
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
    const parsed = adminProductPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product update data" },
        { status: 400 }
      );
    }

    const { imageUrl, galleryImages, ...rest } = parsed.data;
    const product = await prisma.$transaction(async (tx) => {
      if (imageUrl) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        const imgRows = [
          {
            productId: id,
            url: imageUrl,
            altText: rest.title ?? "Product image",
            isPrimary: true,
            displayOrder: 0,
          },
          ...(galleryImages ?? [])
            .filter((u) => u !== imageUrl)
            .map((url, idx) => ({
              productId: id,
              url,
              altText: rest.title ?? `Product image ${idx + 2}`,
              isPrimary: false,
              displayOrder: idx + 1,
            })),
        ];
        await tx.productImage.createMany({ data: imgRows });
      }

      return tx.product.update({
        where: { id },
        data: rest,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          template: { select: { id: true, name: true, type: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
        },
      });
    });

    await writeAuditLog({
      userId: admin.id,
      action: "ADMIN_PRODUCT_UPDATED",
      entityType: "Product",
      entityId: id,
      metadata: { fields: Object.keys(parsed.data) },
      request,
    });

    return NextResponse.json({ product });
  } catch (err) {
    return handlePrismaError(err, "Failed to update product.");
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response || !admin) return response!;
  const { id } = await context.params;
  const hard = request.nextUrl.searchParams.get("hard") === "true";

  try {
    if (hard) {
      await prisma.product.delete({ where: { id } });
    } else {
      await prisma.product.update({
        where: { id },
        data: { isActive: false },
      });
    }

    await writeAuditLog({
      userId: admin.id,
      action: hard ? "ADMIN_PRODUCT_DELETED" : "ADMIN_PRODUCT_ARCHIVED",
      entityType: "Product",
      entityId: id,
      request,
    });

    return NextResponse.json({ ok: true, deleted: hard, archived: !hard });
  } catch (err) {
    return handlePrismaError(err, "Failed to delete product.");
  }
}
