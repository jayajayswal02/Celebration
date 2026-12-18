import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/Admin/AdminDashboard";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    redirect("/dashboard");
  }

  if (!isDatabaseConfigured()) {
    return (
      <AdminDashboard
        stats={{
          revenue: 0,
          paidOrders: 0,
          productsCount: 0,
          celebrationsCount: 0,
          usersCount: 0,
        }}
        products={[]}
        categories={[]}
        orders={[]}
        celebrations={[]}
        coupons={[]}
        users={[]}
      />
    );
  }

  const [products, categories, orders, celebrations, coupons, users] =
    await Promise.all([
      prisma.product.findMany({
        include: { category: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { displayOrder: "asc" },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.celebration.findMany({
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.user.findMany({
        include: { role: true },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);

  const paidOrders = orders.filter((o) => o.status === "PAID");
  const revenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <AdminDashboard
      stats={{
        revenue,
        paidOrders: paidOrders.length,
        productsCount: products.length,
        celebrationsCount: celebrations.filter((c) => c.status === "PUBLISHED")
          .length,
        usersCount: users.length,
      }}
      products={products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        discountPrice: p.discountPrice,
        categoryName: p.category.name,
        isFeatured: p.isFeatured,
        isActive: p.isActive,
        salesCount: p.salesCount,
      }))}
      categories={categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        isOccasion: c.isOccasion,
        productCount: c._count.products,
      }))}
      orders={orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        billingName: o.billingName,
        billingEmail: o.billingEmail,
        totalAmount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
      }))}
      celebrations={celebrations.map((c) => ({
        id: c.id,
        uniqueSlug: c.uniqueSlug,
        title: c.title,
        ownerName: c.user.name,
        status: c.status,
        viewCount: c.viewCount,
      }))}
      coupons={coupons.map((cp) => ({
        id: cp.id,
        code: cp.code,
        discountType: cp.discountType,
        discountValue: cp.discountValue,
        usedCount: cp.usedCount,
        isActive: cp.isActive,
      }))}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role.name,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
