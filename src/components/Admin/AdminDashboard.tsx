"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/common/StoreProvider";
import { formatDate, formatPrice, slugify } from "@/lib/format";
import styles from "./AdminDashboard.module.css";

interface AdminProductRow {
  id: string;
  title: string;
  slug: string;
  price: number;
  discountPrice: number | null;
  categoryName: string;
  isFeatured: boolean;
  isActive: boolean;
  salesCount: number;
}

interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  isOccasion: boolean;
  productCount: number;
}

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  billingName: string;
  billingEmail: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

interface AdminCelebrationRow {
  id: string;
  uniqueSlug: string;
  title: string;
  ownerName: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "FLAGGED";
  viewCount: number;
}

interface AdminCouponRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  usedCount: number;
  isActive: boolean;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface Props {
  stats: {
    revenue: number;
    paidOrders: number;
    productsCount: number;
    celebrationsCount: number;
    usersCount: number;
  };
  products: AdminProductRow[];
  categories: AdminCategoryRow[];
  orders: AdminOrderRow[];
  celebrations: AdminCelebrationRow[];
  coupons: AdminCouponRow[];
  users: AdminUserRow[];
}

type AdminTab =
  | "analytics"
  | "products"
  | "categories"
  | "orders"
  | "celebrations"
  | "coupons"
  | "customers";

export function AdminDashboard({
  stats,
  products: initialProducts,
  categories: initialCategories,
  orders,
  celebrations: initialCelebrations,
  coupons: initialCoupons,
  users,
}: Props) {
  const { showToast } = useStore();
  const [tab, setTab] = useState<AdminTab>("analytics");
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [celebrations, setCelebrations] = useState(initialCelebrations);
  const [coupons, setCoupons] = useState(initialCoupons);

  // Create Product Form State
  const [prodTitle, setProdTitle] = useState("");
  const [prodPrice, setProdPrice] = useState(999);
  const [prodDiscount, setProdDiscount] = useState(749);
  const [prodCatId, setProdCatId] = useState(initialCategories[0]?.id ?? "");
  const [prodDesc, setProdDesc] = useState("");
  const [creatingProd, setCreatingProd] = useState(false);

  // Create Category Form State
  const [catName, setCatName] = useState("");
  const [catTagline, setCatTagline] = useState("");
  const [catOccasion, setCatOccasion] = useState(false);

  // Create Coupon Form State
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [couponVal, setCouponVal] = useState(15);

  async function handleToggleProduct(p: AdminProductRow, field: "isFeatured" | "isActive") {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !p[field] }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, [field]: !p[field] } : item
        )
      );
      showToast("Product updated!");
    } else {
      showToast("Unable to update product.", "error");
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!prodTitle.trim() || !prodCatId) return;
    setCreatingProd(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: prodTitle.trim(),
          slug: `${slugify(prodTitle)}-${Date.now().toString(36)}`,
          shortDescription: prodDesc.trim() || `${prodTitle.trim()} — personalized digital celebration experience.`,
          description:
            prodDesc.trim().length >= 20
              ? prodDesc.trim()
              : `${prodTitle.trim()} — complete personalized digital celebration experience with instant delivery and custom share link.`,
          price: Number(prodPrice),
          discountPrice: Number(prodDiscount) || null,
          categoryId: prodCatId,
          imageUrl: "/images/products/wedding-website.svg",
          features: ["Instant Digital Access", "Custom Share Link", "Mobile Responsive"],
          tags: ["featured"],
          isFeatured: true,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.product) {
        setProducts((prev) => [
          {
            id: data.product.id,
            title: data.product.title,
            slug: data.product.slug,
            price: data.product.price,
            discountPrice: data.product.discountPrice,
            categoryName:
              categories.find((c) => c.id === prodCatId)?.name ?? "Marketplace",
            isFeatured: true,
            isActive: true,
            salesCount: 0,
          },
          ...prev,
        ]);
        setProdTitle("");
        setProdDesc("");
        showToast("New product created dynamically!");
      } else {
        showToast(data.error ?? "Failed to create product.", "error");
      }
    } finally {
      setCreatingProd(false);
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: catName.trim(),
        slug: slugify(catName),
        shortTagline: catTagline.trim() || null,
        isOccasion: catOccasion,
      }),
    });
    const data = await res.json();
    if (res.ok && data.category) {
      setCategories((prev) => [
        ...prev,
        {
          id: data.category.id,
          name: data.category.name,
          slug: data.category.slug,
          isOccasion: data.category.isOccasion,
          productCount: 0,
        },
      ]);
      setCatName("");
      setCatTagline("");
      showToast("Category created!");
    } else {
      showToast(data.error ?? "Failed to create category", "error");
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode.trim().toUpperCase(),
        discountType: couponType,
        discountValue: Number(couponVal),
        minOrderAmount: 299,
      }),
    });
    const data = await res.json();
    if (res.ok && data.coupon) {
      setCoupons((prev) => [data.coupon, ...prev]);
      setCouponCode("");
      showToast(`Coupon ${data.coupon.code} created!`);
    } else {
      showToast(data.error ?? "Unable to create coupon", "error");
    }
  }

  async function handleModerateCelebration(
    id: string,
    status: "PUBLISHED" | "FLAGGED" | "ARCHIVED"
  ) {
    const res = await fetch(`/api/admin/celebrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setCelebrations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
      showToast(`Celebration marked as ${status}`);
    } else {
      showToast("Moderation update failed.", "error");
    }
  }

  return (
    <div className={`ct-container ${styles.wrapper}`}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Platform Control Center</span>
          <h1 className={styles.title}>Celebration Treasure Admin</h1>
        </div>
        <Link href="/dashboard" className={styles.backBtn}>
          Customer View
        </Link>
      </div>

      <div className={styles.tabs}>
        {(
          [
            ["analytics", "Analytics"],
            ["products", "Products"],
            ["categories", "Categories"],
            ["orders", "Orders"],
            ["celebrations", "Moderation"],
            ["coupons", "Coupons"],
            ["customers", "Customers"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`${styles.tabBtn} ${tab === key ? styles.tabActive : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "analytics" && (
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span>Total Paid Revenue</span>
            <strong>{formatPrice(stats.revenue)}</strong>
          </div>
          <div className={styles.statCard}>
            <span>Paid Orders</span>
            <strong>{stats.paidOrders}</strong>
          </div>
          <div className={styles.statCard}>
            <span>Catalog Products</span>
            <strong>{stats.productsCount}</strong>
          </div>
          <div className={styles.statCard}>
            <span>Live Celebrations</span>
            <strong>{stats.celebrationsCount}</strong>
          </div>
          <div className={styles.statCard}>
            <span>Registered Users</span>
            <strong>{stats.usersCount}</strong>
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className={styles.twoCol}>
          <div className={styles.panel}>
            <h2>Catalog Products ({products.length})</h2>
            <div className={styles.tableList}>
              {products.map((p) => (
                <div key={p.id} className={styles.rowCard}>
                  <div>
                    <strong>{p.title}</strong>
                    <p className={styles.meta}>
                      {p.categoryName} · {formatPrice(p.discountPrice ?? p.price)} ·{" "}
                      {p.salesCount} sales
                    </p>
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      onClick={() => handleToggleProduct(p, "isFeatured")}
                      className={styles.smallBtn}
                    >
                      {p.isFeatured ? "Unfeature" : "Feature"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleProduct(p, "isActive")}
                      className={styles.smallBtn}
                    >
                      {p.isActive ? "Disable" : "Enable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateProduct} className={styles.formPanel}>
            <h2>Add New Product</h2>
            <input
              type="text"
              required
              value={prodTitle}
              onChange={(e) => setProdTitle(e.target.value)}
              placeholder="Product Title"
              className={styles.input}
            />
            <select
              value={prodCatId}
              onChange={(e) => setProdCatId(e.target.value)}
              className={styles.input}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              value={prodPrice}
              onChange={(e) => setProdPrice(Number(e.target.value))}
              placeholder="Regular Price (INR)"
              className={styles.input}
            />
            <input
              type="number"
              value={prodDiscount}
              onChange={(e) => setProdDiscount(Number(e.target.value))}
              placeholder="Sale Price (INR)"
              className={styles.input}
            />
            <textarea
              rows={3}
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              placeholder="Product description (20+ chars)"
              className={styles.input}
            />
            <button
              type="submit"
              disabled={creatingProd}
              className={styles.primaryBtn}
            >
              {creatingProd ? "Creating..." : "Create Product"}
            </button>
          </form>
        </div>
      )}

      {tab === "categories" && (
        <div className={styles.twoCol}>
          <div className={styles.panel}>
            <h2>Categories &amp; Occasions ({categories.length})</h2>
            <div className={styles.tableList}>
              {categories.map((c) => (
                <div key={c.id} className={styles.rowCard}>
                  <div>
                    <strong>{c.name}</strong>
                    <p className={styles.meta}>
                      /{c.slug} · {c.isOccasion ? "Occasion" : "Marketplace"} ·{" "}
                      {c.productCount} products
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={handleCreateCategory} className={styles.formPanel}>
            <h2>Add Category / Occasion</h2>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className={styles.input}
            />
            <input
              type="text"
              value={catTagline}
              onChange={(e) => setCatTagline(e.target.value)}
              placeholder="Short Tagline"
              className={styles.input}
            />
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={catOccasion}
                onChange={(e) => setCatOccasion(e.target.checked)}
              />
              <span>Show in Explore by Occasion</span>
            </label>
            <button type="submit" className={styles.primaryBtn}>
              Save Category
            </button>
          </form>
        </div>
      )}

      {tab === "orders" && (
        <div className={styles.panel}>
          <h2>Recent Orders ({orders.length})</h2>
          <div className={styles.tableList}>
            {orders.map((o) => (
              <div key={o.id} className={styles.rowCard}>
                <div>
                  <strong>{o.orderNumber}</strong>
                  <p className={styles.meta}>
                    {o.billingName} ({o.billingEmail}) · {formatDate(o.createdAt)}
                  </p>
                </div>
                <div className={styles.rowActions}>
                  <span className={styles.badge}>{o.status}</span>
                  <strong>{formatPrice(o.totalAmount)}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "celebrations" && (
        <div className={styles.panel}>
          <h2>Celebration Moderation ({celebrations.length})</h2>
          <div className={styles.tableList}>
            {celebrations.map((c) => (
              <div key={c.id} className={styles.rowCard}>
                <div>
                  <strong>{c.title}</strong>
                  <p className={styles.meta}>
                    Owner: {c.ownerName} · /celebrate/{c.uniqueSlug} · {c.viewCount} views ·{" "}
                    <strong>{c.status}</strong>
                  </p>
                </div>
                <div className={styles.rowActions}>
                  <Link href={`/celebrate/${c.uniqueSlug}`} className={styles.smallBtn}>
                    View
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleModerateCelebration(c.id, "PUBLISHED")}
                    className={styles.smallBtn}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModerateCelebration(c.id, "FLAGGED")}
                    className={styles.smallBtn}
                  >
                    Flag
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "coupons" && (
        <div className={styles.twoCol}>
          <div className={styles.panel}>
            <h2>Active Coupons ({coupons.length})</h2>
            <div className={styles.tableList}>
              {coupons.map((cp) => (
                <div key={cp.id} className={styles.rowCard}>
                  <div>
                    <strong>{cp.code}</strong>
                    <p className={styles.meta}>
                      {cp.discountType === "PERCENT"
                        ? `${cp.discountValue}% OFF`
                        : `₹${cp.discountValue} OFF`}{" "}
                      · Used {cp.usedCount} times
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateCoupon} className={styles.formPanel}>
            <h2>Create Coupon</h2>
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="CODE (e.g. FESTIVE25)"
              className={styles.input}
            />
            <select
              value={couponType}
              onChange={(e) =>
                setCouponType(e.target.value as "PERCENT" | "FIXED")
              }
              className={styles.input}
            >
              <option value="PERCENT">Percentage (%)</option>
              <option value="FIXED">Fixed Amount (INR)</option>
            </select>
            <input
              type="number"
              required
              value={couponVal}
              onChange={(e) => setCouponVal(Number(e.target.value))}
              className={styles.input}
            />
            <button type="submit" className={styles.primaryBtn}>
              Create Coupon
            </button>
          </form>
        </div>
      )}

      {tab === "customers" && (
        <div className={styles.panel}>
          <h2>Registered Users ({users.length})</h2>
          <div className={styles.tableList}>
            {users.map((u) => (
              <div key={u.id} className={styles.rowCard}>
                <div>
                  <strong>{u.name}</strong>
                  <p className={styles.meta}>
                    {u.email} · Joined {formatDate(u.createdAt)}
                  </p>
                </div>
                <span className={styles.badge}>{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
