import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function emptyOverview() {
  return {
    dbConfigured: false,
    kpis: {
      totalRevenue: 0,
      totalOrders: 0,
      totalCustomers: 0,
      totalProducts: 0,
      activeCelebrations: 0,
      totalGamePurchases: 0,
      pendingOrders: 0,
      paidOrders: 0,
    },
    revenueSeries: [],
    orderStatusStats: [],
    popularProducts: [],
    popularGames: [],
    recentOrders: [],
    recentCustomers: [],
    unreadNotifications: 0,
  };
}

export async function GET(request: NextRequest) {
  const { admin, response } = await requireAdminApi(request, { skipDbCheck: true });
  if (response || !admin) return response!;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(emptyOverview());
  }

  try {
    const range = request.nextUrl.searchParams.get("range") === "30d" ? 30 : 12;
    const isDaily = request.nextUrl.searchParams.get("range") === "30d";

    const [
      allOrders,
      totalCustomers,
      totalProducts,
      activeCelebrations,
      gameStats,
      popularProductsRaw,
      popularGamesRaw,
      recentOrdersRaw,
      recentCustomersRaw,
      unreadNotifications,
    ] = await Promise.all([
      prisma.order.findMany({
        select: {
          totalAmount: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.user.count({
        where: { role: { name: "CUSTOMER" } },
      }),
      prisma.product.count(),
      prisma.celebration.count({ where: { status: "PUBLISHED" } }),
      prisma.gameItem.aggregate({
        _sum: { purchaseCount: true },
      }),
      prisma.product.findMany({
        select: {
          id: true,
          title: true,
          salesCount: true,
          price: true,
          discountPrice: true,
          ratingAvg: true,
        },
        orderBy: { salesCount: "desc" },
        take: 6,
      }),
      prisma.gameItem.findMany({
        select: {
          id: true,
          title: true,
          category: true,
          playCount: true,
          purchaseCount: true,
        },
        orderBy: [{ purchaseCount: "desc" }, { playCount: "desc" }],
        take: 6,
      }),
      prisma.order.findMany({
        select: {
          id: true,
          orderNumber: true,
          billingName: true,
          billingEmail: true,
          totalAmount: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.user.findMany({
        where: { role: { name: "CUSTOMER" } },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.notification.count({
        where: { userId: admin.id, isRead: false },
      }),
    ]);

    const statusMap = new Map<string, number>();
    let totalRevenue = 0;
    let paidOrders = 0;
    let pendingOrders = 0;

    for (const o of allOrders) {
      statusMap.set(o.status, (statusMap.get(o.status) ?? 0) + 1);
      if (o.status === "PAID") {
        totalRevenue += o.totalAmount;
        paidOrders++;
      } else if (o.status === "PENDING") {
        pendingOrders++;
      }
    }

    // Build revenue series (either last 12 months or last 30 days)
    const now = new Date();
    const bucketMap = new Map<string, { label: string; revenue: number; orders: number }>();

    if (isDaily) {
      for (let i = range - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        bucketMap.set(key, { label, revenue: 0, orders: 0 });
      }
      for (const o of allOrders) {
        const key = o.createdAt.toISOString().slice(0, 10);
        const bucket = bucketMap.get(key);
        if (bucket) {
          bucket.orders += 1;
          if (o.status === "PAID") bucket.revenue += o.totalAmount;
        }
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
        bucketMap.set(key, { label, revenue: 0, orders: 0 });
      }
      for (const o of allOrders) {
        const key = `${o.createdAt.getFullYear()}-${String(o.createdAt.getMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        if (bucket) {
          bucket.orders += 1;
          if (o.status === "PAID") bucket.revenue += o.totalAmount;
        }
      }
    }

    return NextResponse.json({
      dbConfigured: true,
      kpis: {
        totalRevenue,
        totalOrders: allOrders.length,
        totalCustomers,
        totalProducts,
        activeCelebrations,
        totalGamePurchases: gameStats._sum.purchaseCount ?? 0,
        pendingOrders,
        paidOrders,
      },
      revenueSeries: Array.from(bucketMap.values()),
      orderStatusStats: Array.from(statusMap.entries()).map(([status, count]) => ({
        status,
        count,
      })),
      popularProducts: popularProductsRaw.map((p) => ({
        id: p.id,
        title: p.title,
        salesCount: p.salesCount,
        revenueEstimate: (p.discountPrice ?? p.price) * p.salesCount,
        ratingAvg: p.ratingAvg,
      })),
      popularGames: popularGamesRaw,
      recentOrders: recentOrdersRaw.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
      })),
      recentCustomers: recentCustomersRaw.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        createdAt: c.createdAt.toISOString(),
        ordersCount: c._count.orders,
      })),
      unreadNotifications,
    });
  } catch (err) {
    console.error("[admin-overview] database query failed:", err);
    return NextResponse.json(emptyOverview());
  }
}
