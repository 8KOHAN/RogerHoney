import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product, ProductVariant } from "../../../entities/product/model/types";

const CART_STORAGE_KEY = "rogerHoneyCart:v1";
const MAX_ITEM_QUANTITY = 99;

export interface CartItem {
  key: string;
  productId: number;
  variantId: number | null;
  productName: string;
  imageUrl: string;
  variantAmount: string | null;
  variantUnit: string | null;
  unitPrice: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (product: Product, variant: ProductVariant | null, productName: string, quantity?: number) => void;
  ensureItemQuantity: (product: Product, variant: ProductVariant | null, productName: string, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeQuantity(value: unknown): number {
  const quantity = typeof value === "number" ? Math.floor(value) : Number(value);
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.floor(quantity)));
}

function parseStoredCart(rawValue: string | null): CartItem[] {
  if (!rawValue) return [];

  try {
    const parsed: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) return [];

    const normalizedItems = parsed.flatMap((value): CartItem[] => {
      if (!isRecord(value)) return [];
      const productId = Number(value.productId);
      const variantId = value.variantId === null ? null : Number(value.variantId);
      const unitPrice = Number(value.unitPrice);
      const quantity = normalizeQuantity(value.quantity);
      const productName = typeof value.productName === "string" ? value.productName.trim() : "";
      const imageUrl = typeof value.imageUrl === "string" ? value.imageUrl : "";
      const variantAmount = typeof value.variantAmount === "string" ? value.variantAmount : null;
      const variantUnit = typeof value.variantUnit === "string" ? value.variantUnit : null;

      if (
        !Number.isInteger(productId) || productId < 1 ||
        (variantId !== null && (!Number.isInteger(variantId) || variantId < 1)) ||
        !Number.isFinite(unitPrice) || unitPrice < 0 ||
        !productName
      ) return [];

      const key = `${productId}:${variantId ?? "base"}`;
      return [{
        key,
        productId,
        variantId,
        productName,
        imageUrl,
        variantAmount,
        variantUnit,
        unitPrice,
        quantity,
      }];
    });

    const uniqueItems = new Map<string, CartItem>();
    normalizedItems.forEach((item) => {
      const existing = uniqueItems.get(item.key);
      uniqueItems.set(item.key, existing
        ? { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, existing.quantity + item.quantity) }
        : item);
    });

    return [...uniqueItems.values()];
  } catch {
    return [];
  }
}

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];

  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readStoredCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The cart remains usable for this tab when browser storage is unavailable.
    }
  }, [items]);

  useEffect(() => {
    const syncCartFromAnotherTab = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        setItems(parseStoredCart(event.newValue));
      }
    };

    window.addEventListener("storage", syncCartFromAnotherTab);
    return () => window.removeEventListener("storage", syncCartFromAnotherTab);
  }, []);

  const addItem = useCallback((
    product: Product,
    variant: ProductVariant | null,
    productName: string,
    quantity = 1,
  ) => {
    const productId = Number(product.id);
    const variantId = variant?.id ?? null;
    const unitPrice = Number(variant?.price ?? product.price);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isFinite(unitPrice) || unitPrice < 0) return;

    const key = `${productId}:${variantId ?? "base"}`;
    const nextQuantity = normalizeQuantity(quantity);
    const nextItem: CartItem = {
      key,
      productId,
      variantId,
      productName: productName.trim() || product.name,
      imageUrl: product.image_url ?? "",
      variantAmount: variant?.amount ?? null,
      variantUnit: variant?.unit ?? null,
      unitPrice,
      quantity: nextQuantity,
    };

    setItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.key === key);
      if (!existingItem) return [...currentItems, nextItem];

      return currentItems.map((item) => item.key === key
        ? {
          ...nextItem,
          quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + nextQuantity),
        }
        : item);
    });
  }, []);

  const ensureItemQuantity = useCallback((
    product: Product,
    variant: ProductVariant | null,
    productName: string,
    quantity = 1,
  ) => {
    const productId = Number(product.id);
    const variantId = variant?.id ?? null;
    const unitPrice = Number(variant?.price ?? product.price);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isFinite(unitPrice) || unitPrice < 0) return;

    const key = `${productId}:${variantId ?? "base"}`;
    const requestedQuantity = normalizeQuantity(quantity);
    const nextItem: CartItem = {
      key,
      productId,
      variantId,
      productName: productName.trim() || product.name,
      imageUrl: product.image_url ?? "",
      variantAmount: variant?.amount ?? null,
      variantUnit: variant?.unit ?? null,
      unitPrice,
      quantity: requestedQuantity,
    };

    setItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.key === key);
      if (!existingItem) return [...currentItems, nextItem];

      const nextQuantity = Math.max(existingItem.quantity, requestedQuantity);
      return currentItems.map((item) => item.key === key
        ? { ...nextItem, quantity: nextQuantity }
        : item);
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (!Number.isFinite(quantity) || quantity < 1) {
      setItems((currentItems) => currentItems.filter((item) => item.key !== key));
      return;
    }

    const nextQuantity = normalizeQuantity(quantity);
    setItems((currentItems) => currentItems.map((item) => item.key === key
      ? { ...item, quantity: nextQuantity }
      : item));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((currentItems) => currentItems.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.unitPrice * item.quantity, 0),
    addItem,
    ensureItemQuantity,
    updateQuantity,
    removeItem,
    clearCart,
  }), [items, addItem, ensureItemQuantity, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider.");
  return context;
}
