"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { AuthUserDTO, CartItemDTO, ProductCardDTO } from "@/types";
import styles from "./StoreProvider.module.css";

interface ToastMessage {
  id: string;
  text: string;
  tone: "success" | "info" | "error";
}

interface StoreContextValue {
  user: AuthUserDTO | null;
  setUser: (user: AuthUserDTO | null) => void;
  cartItems: CartItemDTO[];
  cartCount: number;
  wishlistIds: string[];
  wishlistCount: number;
  addToCart: (product: ProductCardDTO, quantity?: number) => Promise<void>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => void;
  toggleWishlist: (productId: string, title?: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  showToast: (text: string, tone?: "success" | "info" | "error") => void;
  refreshUser: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "ct_cart_v1";
const WISHLIST_STORAGE_KEY = "ct_wishlist_v1";

export function StoreProvider({
  initialUser,
  children,
}: {
  initialUser: AuthUserDTO | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AuthUserDTO | null>(initialUser);
  const [cartItems, setCartItems] = useState<CartItemDTO[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, tone: "success" | "info" | "error" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  // Hydrate cart & wishlist from server (if logged in) or localStorage
  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart) as CartItemDTO[];
        if (Array.isArray(parsed)) setCartItems(parsed);
      }
      const rawWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (rawWish) {
        const parsedWish = JSON.parse(rawWish) as string[];
        if (Array.isArray(parsedWish)) setWishlistIds(parsedWish);
      }
    } catch {
      // ignore storage errors
    }

    if (initialUser) {
      fetch("/api/cart")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.items && Array.isArray(data.items) && data.items.length > 0) {
            setCartItems(data.items);
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(data.items));
          }
        })
        .catch(() => {});

      fetch("/api/wishlist")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.productIds && Array.isArray(data.productIds)) {
            setWishlistIds(data.productIds);
            localStorage.setItem(
              WISHLIST_STORAGE_KEY,
              JSON.stringify(data.productIds)
            );
          }
        })
        .catch(() => {});
    }
  }, [initialUser]);

  const persistCart = useCallback((next: CartItemDTO[]) => {
    setCartItems(next);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const addToCart = useCallback(
    async (product: ProductCardDTO, quantity = 1) => {
      const unitPrice = product.discountPrice ?? product.price;
      const existing = cartItems.find((i) => i.productId === product.id);
      const next = existing
        ? cartItems.map((i) =>
            i.productId === product.id
              ? { ...i, quantity: i.quantity + quantity }
              : i
          )
        : [
            ...cartItems,
            {
              id: `ci-${product.id}`,
              productId: product.id,
              slug: product.slug,
              title: product.title,
              imageUrl: product.imageUrl,
              unitPrice,
              originalPrice: product.price,
              quantity,
              categoryName: product.categoryName,
            },
          ];

      persistCart(next);
      showToast(`Added "${product.title}" to your cart`);

      if (user) {
        fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id, quantity }),
        }).catch(() => {});
      }
    },
    [cartItems, persistCart, showToast, user]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      if (quantity <= 0) {
        const next = cartItems.filter((i) => i.productId !== productId);
        persistCart(next);
      } else {
        const next = cartItems.map((i) =>
          i.productId === productId ? { ...i, quantity } : i
        );
        persistCart(next);
      }
      if (user) {
        fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        }).catch(() => {});
      }
    },
    [cartItems, persistCart, user]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      const next = cartItems.filter((i) => i.productId !== productId);
      persistCart(next);
      showToast("Removed item from cart", "info");
      if (user) {
        fetch(`/api/cart?productId=${encodeURIComponent(productId)}`, {
          method: "DELETE",
        }).catch(() => {});
      }
    },
    [cartItems, persistCart, showToast, user]
  );

  const clearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  const toggleWishlist = useCallback(
    async (productId: string, title?: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      setWishlistIds(next);
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(
        exists
          ? `Removed ${title ? `"${title}"` : "item"} from wishlist`
          : `Saved ${title ? `"${title}"` : "item"} to your wishlist`,
        exists ? "info" : "success"
      );

      if (user) {
        fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        }).catch(() => {});
      }
    },
    [wishlistIds, showToast, user]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = (await res.json()) as { user: AuthUserDTO | null };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlistIds.length;

  return (
    <StoreContext.Provider
      value={{
        user,
        setUser,
        cartItems,
        cartCount,
        wishlistIds,
        wishlistCount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isWishlisted,
        showToast,
        refreshUser,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className={styles.toastStack} aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`${styles.toast} ${
                t.tone === "error"
                  ? styles.toastError
                  : t.tone === "info"
                  ? styles.toastInfo
                  : styles.toastSuccess
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}
