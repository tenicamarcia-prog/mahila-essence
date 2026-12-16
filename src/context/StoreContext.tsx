"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CartItem,
  Coupon,
  Product,
  ProductVariant,
  ShippingOption,
  StoreSettings,
} from "@/types";
import { DEFAULT_STORE_SETTINGS } from "@/lib/default-settings";

interface StoreContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  removeFromCart: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  itemCount: number;
  subtotal: number;
  totalWeightGrams: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  applyCoupon: (coupon: Coupon, discount: number) => void;
  removeCoupon: () => void;
  selectedShipping: ShippingOption | null;
  shippingCep: string;
  setSelectedShipping: (option: ShippingOption | null, cep?: string) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "mahila_cart_v1";
const THEME_STORAGE_KEY = "mahila_theme_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [selectedShipping, setSelectedShippingState] =
    useState<ShippingOption | null>(null);
  const [shippingCep, setShippingCep] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const applyThemeColors = useCallback((s: StoreSettings, isDark: boolean) => {
    const root = document.documentElement;
    if (!isDark) {
      root.style.setProperty("--bg-primary", s.color_bg || "#FAF6F2");
      root.style.setProperty("--bg-card", s.color_card || "#F2E9E1");
      root.style.setProperty("--text-primary", s.color_text || "#4A3525");
      root.style.setProperty("--accent-bronze", s.color_accent || "#8C6239");
    } else {
      root.style.removeProperty("--bg-primary");
      root.style.removeProperty("--bg-card");
      root.style.removeProperty("--text-primary");
      root.style.removeProperty("--accent-bronze");
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
          applyThemeColors(
            data.settings,
            document.documentElement.classList.contains("dark")
          );
        }
      }
    } catch {
      // ignore
    }
  }, [applyThemeColors]);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
    refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items, hydrated]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
        localStorage.setItem(THEME_STORAGE_KEY, "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem(THEME_STORAGE_KEY, "light");
      }
      applyThemeColors(settings, next);
      return next;
    });
  }, [applyThemeColors, settings]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.variant.id === variant.id);
        if (existing) {
          const nextQty = Math.min(variant.stock, existing.quantity + quantity);
          return prev.map((i) =>
            i.variant.id === variant.id ? { ...i, quantity: nextQty } : i
          );
        }
        return [
          ...prev,
          { product, variant, quantity: Math.min(variant.stock, quantity) },
        ];
      });
      setIsCartOpen(true);
    },
    []
  );

  const removeFromCart = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variant.id !== variantId));
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variant.id !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variant.id === variantId
          ? { ...i, quantity: Math.min(i.variant.stock, quantity) }
          : i
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setSelectedShippingState(null);
  }, []);

  const subtotal = useMemo(
    () =>
      Number(
        items
          .reduce(
            (sum, i) =>
              sum +
              (i.variant.price_override ?? i.product.price) * i.quantity,
            0
          )
          .toFixed(2)
      ),
    [items]
  );

  const totalWeightGrams = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (i.product.weight_grams || 250) * i.quantity,
        0
      ),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  // Recalcula desconto do cupom se subtotal mudar
  useEffect(() => {
    if (!appliedCoupon) return;
    if (subtotal < appliedCoupon.min_order_value) {
      setAppliedCoupon(null);
      setCouponDiscount(0);
      return;
    }
    const nextDiscount =
      appliedCoupon.discount_type === "percent"
        ? Number(((subtotal * appliedCoupon.discount_value) / 100).toFixed(2))
        : Math.min(subtotal, appliedCoupon.discount_value);
    setCouponDiscount(nextDiscount);
  }, [subtotal, appliedCoupon]);

  const applyCoupon = useCallback((coupon: Coupon, discount: number) => {
    setAppliedCoupon(coupon);
    setCouponDiscount(discount);
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
  }, []);

  const setSelectedShipping = useCallback(
    (option: ShippingOption | null, cep?: string) => {
      setSelectedShippingState(option);
      if (cep !== undefined) setShippingCep(cep);
    },
    []
  );

  return (
    <StoreContext.Provider
      value={{
        items,
        isCartOpen,
        openCart,
        closeCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        itemCount,
        subtotal,
        totalWeightGrams,
        appliedCoupon,
        couponDiscount,
        applyCoupon,
        removeCoupon,
        selectedShipping,
        shippingCep,
        setSelectedShipping,
        darkMode,
        toggleDarkMode,
        settings,
        refreshSettings,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
