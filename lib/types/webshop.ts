export type ProductCategory = "extensions" | "tools" | "care";

export type HairTexture = "straight" | "wavy" | "curly";

export type HairType = "asian" | "russian";

// Kategorija nijanse — određuje stupac u cjeniku ruske kose (slika 2026-12-10)
export type ShadeType = "standard" | "ombre_mix";

export const SHADE_TYPE_LABELS: Record<ShadeType, string> = {
  standard: "Standard",
  ombre_mix: "Ombré / Mix",
};

export interface ProductVariant {
  id: string;
  hairType?: HairType | null;
  lengthCm: number | null;
  weightG: number | null;
  texture: HairTexture | null;
  color: string | null;
  colorHex?: string | null;
  imageUrl?: string | null;
  price: number; // in euros on the client
  stockQuantity: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  shadeType?: ShadeType | null;
  images: string[];
  inStock: boolean;
  stockQuantity: number;
  specifications?: Record<string, string>;
  featured?: boolean;
  weightGrams?: number | null;
  hasVariants?: boolean;
  variants?: ProductVariant[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  // Snapshot of the chosen combination for variant products
  variant?: ProductVariant;
}

// Variants created ahead of pricing (price 0) stay hidden in the shop until
// an admin enters their price; the admin forms still see them via the raw API.
export function pricedVariantsOnly<T extends { variants?: ProductVariant[] }>(
  product: T
): T {
  if (!product.variants) return product;
  return { ...product, variants: product.variants.filter((v) => v.price > 0) };
}

export const TEXTURE_LABELS: Record<HairTexture, string> = {
  straight: "Ravna",
  wavy: "Valovita",
  curly: "Kovrčava",
};

// Pune nazive linija zadala klijentica (mail 2026-12-10)
export const HAIR_TYPE_LABELS: Record<HairType, string> = {
  asian: "AZIJSKA KOSA - Brendia Pro Professional Hair",
  russian: "RUSKA KOSA - Brendia Pro Premium Hair",
};

export const HAIR_TYPE_SHORT_LABELS: Record<HairType, string> = {
  asian: "Azijska kosa",
  russian: "Ruska kosa",
};

export const VARIANT_LENGTHS_CM = [40, 50, 60, 70];
export const VARIANT_WEIGHTS_G = [50, 60, 120];
export const VARIANT_TEXTURES: HairTexture[] = ["straight", "wavy", "curly"];

// Ruska linija dolazi u fiksnim kombinacijama duljine i gramaže (cjenik
// 2026-12-10); admin forma nudi točno ove parove
export const RUSSIAN_HAIR_COMBOS: Array<{ lengthCm: number; weightG: number }> = [
  { lengthCm: 30, weightG: 75 },
  { lengthCm: 40, weightG: 85 },
  { lengthCm: 45, weightG: 85 },
  { lengthCm: 50, weightG: 85 },
  { lengthCm: 60, weightG: 100 },
  { lengthCm: 70, weightG: 100 },
];

// "Ruska kosa · 40 cm · 85 g" — used in cart, orders and checkout line items
export function variantLabel(variant: {
  hairType?: HairType | null;
  lengthCm: number | null;
  weightG: number | null;
  texture: HairTexture | null;
  color?: string | null;
}): string {
  const parts: string[] = [];
  if (variant.hairType) parts.push(HAIR_TYPE_SHORT_LABELS[variant.hairType]);
  if (variant.lengthCm) parts.push(`${variant.lengthCm} cm`);
  if (variant.weightG) parts.push(`${variant.weightG} g`);
  if (variant.texture) parts.push(TEXTURE_LABELS[variant.texture]);
  if (variant.color) parts.push(variant.color);
  return parts.join(" · ");
}

export interface CartState {
  items: CartItem[];
  isLoading: boolean;
}

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled";

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  shippingAddress?: ShippingAddress;
  notes?: string;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Na čekanju",
  processing: "U obradi",
  shipped: "Poslano",
  delivered: "Dostavljeno",
  cancelled: "Otkazano",
};

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  phone: string;
}

// Helper constants
export const SHIPPING_THRESHOLD = 100; // Free shipping over 100 EUR
export const SHIPPING_COST = 9.99;

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  extensions: "Ekstenzije",
  tools: "Alati",
  care: "Njega",
};
