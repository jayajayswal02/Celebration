export type AdminSectionId =
  | "dashboard"
  | "products"
  | "categories"
  | "celebration-websites"
  | "digital-invitations"
  | "digital-gifts"
  | "gift-cards"
  | "games"
  | "orders"
  | "payments"
  | "customers"
  | "enquiries"
  | "coupons"
  | "reviews"
  | "cms"
  | "corporate-events"
  | "college-events"
  | "analytics"
  | "staff"
  | "settings";

export interface AdminNavItem {
  id: AdminSectionId;
  label: string;
  group: "Overview" | "Catalog" | "Operations" | "Content & Events" | "System";
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { id: "dashboard", label: "Dashboard", group: "Overview" },
  { id: "products", label: "Products", group: "Catalog" },
  { id: "categories", label: "Categories", group: "Catalog" },
  { id: "celebration-websites", label: "Celebration Websites", group: "Catalog" },
  { id: "digital-invitations", label: "Digital Invitations", group: "Catalog" },
  { id: "digital-gifts", label: "Digital Gifts", group: "Catalog" },
  { id: "gift-cards", label: "Gift Cards", group: "Catalog" },
  { id: "games", label: "Games", group: "Catalog" },
  { id: "orders", label: "Orders", group: "Operations" },
  { id: "payments", label: "Payments", group: "Operations" },
  { id: "customers", label: "Customers", group: "Operations" },
  { id: "enquiries", label: "Enquiries", group: "Operations" },
  { id: "coupons", label: "Coupons & Discounts", group: "Operations" },
  { id: "reviews", label: "Reviews", group: "Operations" },
  { id: "cms", label: "Website Content", group: "Content & Events" },
  { id: "corporate-events", label: "Corporate Events", group: "Content & Events" },
  { id: "college-events", label: "College Events", group: "Content & Events" },
  { id: "analytics", label: "Analytics & Reports", group: "System" },
  { id: "staff", label: "Admin Staff & Roles", group: "System" },
  { id: "settings", label: "Website Settings", group: "System" },
];

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OverviewData {
  dbConfigured: boolean;
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    activeCelebrations: number;
    totalGamePurchases: number;
    pendingOrders: number;
    paidOrders: number;
  };
  revenueSeries: Array<{ label: string; revenue: number; orders: number }>;
  orderStatusStats: Array<{ status: string; count: number }>;
  popularProducts: Array<{
    id: string;
    title: string;
    salesCount: number;
    revenueEstimate: number;
    ratingAvg: number;
  }>;
  popularGames: Array<{
    id: string;
    title: string;
    category: string;
    playCount: number;
    purchaseCount: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    billingName: string;
    billingEmail: string;
    totalAmount: number;
    status: string;
    createdAt: string;
  }>;
  recentCustomers: Array<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    ordersCount: number;
  }>;
  unreadNotifications: number;
}
