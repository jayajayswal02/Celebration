import { redirect } from "next/navigation";
import { CustomerDashboard } from "@/components/Dashboard/CustomerDashboard";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const { products: catalogProducts } = await getProducts({ limit: 48 });

  let orders: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    status: string;
    createdAt: string;
    items: Array<{ id: string; productTitle: string; quantity: number }>;
  }> = [];

  let celebrations: Array<{
    id: string;
    uniqueSlug: string;
    title: string;
    occasionType: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "FLAGGED";
    viewCount: number;
    wishCount: number;
    rsvpCount: number;
    mediaCount: number;
  }> = [];

  let reviews: Array<{
    id: string;
    productTitle: string;
    rating: number;
    comment: string;
    createdAt: string;
  }> = [];

  let notifications: Array<{
    id: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }> = [];

  if (isDatabaseConfigured()) {
    try {
      const [dbOrders, dbCelebs, dbReviews, dbNotifs] = await Promise.all([
        prisma.order.findMany({
          where: { userId: user.id },
          include: { items: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.celebration.findMany({
          where: { userId: user.id },
          include: {
            _count: { select: { wishes: true, rsvps: true, media: true } },
          },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.review.findMany({
          where: { userId: user.id },
          include: { product: { select: { title: true } } },
          orderBy: { createdAt: "desc" },
        }),
        prisma.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
      ]);

      orders = dbOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        totalAmount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
        items: o.items.map((i) => ({
          id: i.id,
          productTitle: i.productTitle,
          quantity: i.quantity,
        })),
      }));

      celebrations = dbCelebs.map((c) => ({
        id: c.id,
        uniqueSlug: c.uniqueSlug,
        title: c.title,
        occasionType: c.occasionType,
        status: c.status,
        viewCount: c.viewCount,
        wishCount: c._count.wishes,
        rsvpCount: c._count.rsvps,
        mediaCount: c._count.media,
      }));

      reviews = dbReviews.map((r) => ({
        id: r.id,
        productTitle: r.product.title,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
      }));

      notifications = dbNotifs.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      }));
    } catch {
      // safe empty defaults
    }
  }

  return (
    <CustomerDashboard
      user={user}
      orders={orders}
      celebrations={celebrations}
      reviews={reviews}
      notifications={notifications}
      catalogProducts={catalogProducts}
      initialTab={params.tab}
    />
  );
}
