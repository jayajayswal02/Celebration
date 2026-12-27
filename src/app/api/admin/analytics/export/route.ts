import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/auth";
import { buildCsv } from "@/lib/admin/csv";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireAdminApi(request, { fullAdminOnly: true });
  if (response) return response;

  const type = request.nextUrl.searchParams.get("type") ?? "orders";

  if (!isDatabaseConfigured()) {
    return new NextResponse("", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="celebration-treasure-empty.csv"`,
      },
    });
  }

  try {
    let csv = "";
    let filename = `celebration-treasure-${type}.csv`;

    if (type === "customers") {
      const users = await prisma.user.findMany({
        where: { role: { name: "CUSTOMER" } },
        include: { _count: { select: { orders: true, celebrations: true } } },
        orderBy: { createdAt: "desc" },
        take: 1000,
      });
      csv = buildCsv(
        ["Name", "Email", "Phone", "Active", "Orders", "Celebrations", "Joined"],
        users.map((u) => [
          u.name,
          u.email,
          u.phone ?? "",
          u.isActive ? "Yes" : "No",
          u._count.orders,
          u._count.celebrations,
          u.createdAt.toISOString(),
        ])
      );
    } else if (type === "products") {
      const products = await prisma.product.findMany({
        include: { category: { select: { name: true } } },
        orderBy: { salesCount: "desc" },
        take: 1000,
      });
      csv = buildCsv(
        ["Title", "Slug", "Category", "Price", "DiscountPrice", "Sales", "Rating", "Active"],
        products.map((p) => [
          p.title,
          p.slug,
          p.category.name,
          p.price,
          p.discountPrice ?? "",
          p.salesCount,
          p.ratingAvg,
          p.isActive ? "Yes" : "No",
        ])
      );
    } else {
      filename = "celebration-treasure-orders.csv";
      const orders = await prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 1000,
      });
      csv = buildCsv(
        ["OrderNumber", "Customer", "Email", "Subtotal", "Discount", "Tax", "Total", "Status", "CreatedAt"],
        orders.map((o) => [
          o.orderNumber,
          o.billingName,
          o.billingEmail,
          o.subtotal,
          o.discountAmount,
          o.taxAmount,
          o.totalAmount,
          o.status,
          o.createdAt.toISOString(),
        ])
      );
    }

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    const message =
      err instanceof Error
        ? err.message
        : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message?: unknown }).message)
          : "";
    if (
      code === "P1001" ||
      code === "P1002" ||
      code === "P2021" ||
      /can't reach database|database server|name resolution|ENOTFOUND|ECONNREFUSED|fetch failed/i.test(message)
    ) {
      return new NextResponse("", {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="celebration-treasure-empty.csv"`,
        },
      });
    }
    return NextResponse.json({ error: "Failed to export report." }, { status: 500 });
  }
}
