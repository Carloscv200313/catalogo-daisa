import type { PriceTier } from "@/lib/pricing";

export type CatalogId = string | number;
export type ProductType = "single" | "bundle";

export type CatalogImage = {
  id: CatalogId;
  url: string;
  alt: string;
  isCover: boolean;
  sortOrder: number;
};

export type CatalogSize = {
  id: CatalogId;
  code: string;
  label: string;
  sortOrder: number;
};

export type CatalogVariant = {
  id: CatalogId;
  productId: CatalogId;
  name: string;
  isActive: boolean;
  images: CatalogImage[];
  sizes: CatalogSize[];
  sortOrder: number;
};

export type CatalogProduct = {
  id: CatalogId;
  brand: string;
  brandLogoUrl: string;
  category: string;
  name: string;
  description: string;
  productType: ProductType;
  isActive: boolean;
  images: CatalogImage[];
  variants: CatalogVariant[];
  sortOrder: number;
};

export type CatalogSettings = {
  businessName: string;
  adminLogoUrl: string;
  whatsappNumberE164: string;
  whatsappMessageTemplate: string;
  promoText: string;
  promoImageUrl: string;
};

export type CatalogData = {
  settings: CatalogSettings;
  priceTiers: PriceTier[];
  products: CatalogProduct[];
};

export type CatalogLookup = {
  product: CatalogProduct;
  variant: CatalogVariant;
};

export const DEFAULT_BUSINESS_NAME = "Daiza";
export const DEFAULT_WHATSAPP_TEMPLATE = [
  "Hola {{business_name}}, quiero hacer este pedido:",
  "{{items}}",
  "",
  "Total de unidades: {{total_qty}}",
  "Monto estimado: {{total_amount}}",
].join("\n");

export function getIdKey(id: CatalogId): string {
  return String(id);
}

export function getDefaultVariant(
  product: CatalogProduct,
): CatalogVariant | null {
  const activeVariants = product.variants.filter((variant) => variant.isActive);

  if (!activeVariants.length) {
    return null;
  }

  const uniqueVariant = activeVariants.find(
    (variant) => variant.name.trim().toLowerCase() === "único",
  );

  return uniqueVariant ?? activeVariants[0] ?? null;
}

export function getGalleryImages(
  product: CatalogProduct,
  variant?: CatalogVariant | null,
): CatalogImage[] {
  if (
    product.productType === "bundle" &&
    variant &&
    variant.images.length > 0
  ) {
    return variant.images;
  }

  if (product.images.length > 0) {
    return product.images;
  }

  return variant?.images ?? [];
}

export function buildCatalogLookup(products: CatalogProduct[]): {
  productMap: Map<string, CatalogProduct>;
  variantMap: Map<string, CatalogLookup>;
} {
  const productMap = new Map<string, CatalogProduct>();
  const variantMap = new Map<string, CatalogLookup>();

  for (const product of products) {
    productMap.set(getIdKey(product.id), product);

    for (const variant of product.variants) {
      variantMap.set(getIdKey(variant.id), { product, variant });
    }
  }

  return { productMap, variantMap };
}

export function getCoverImage(
  product: CatalogProduct,
  variant?: CatalogVariant | null,
): CatalogImage | null {
  return getGalleryImages(product, variant)[0] ?? null;
}
