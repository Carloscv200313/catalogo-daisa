import {
  DEFAULT_BUSINESS_NAME,
  DEFAULT_WHATSAPP_TEMPLATE,
  type CatalogData,
  type CatalogId,
  type CatalogImage,
  type CatalogProduct,
  type CatalogSettings,
  type CatalogSize,
  type CatalogVariant,
  type ProductType,
  getIdKey,
} from "@/lib/catalog";
import type { PriceTier } from "@/lib/pricing";
import { createPublicSupabaseClient } from "@/lib/supabase/client";

type RawRow = Record<string, unknown>;
type BrandMeta = {
  label: string;
  logoUrl: string;
};

export type CatalogLoadResult = {
  data: CatalogData | null;
  error: string | null;
};

function isRawRow(value: unknown): value is RawRow {
  return typeof value === "object" && value !== null;
}

function toRows(data: unknown): RawRow[] {
  return Array.isArray(data) ? data.filter(isRawRow) : [];
}

function collectUniqueIds(rows: RawRow[], keys: string[] = ["id"]): CatalogId[] {
  const seen = new Set<string>();
  const ids: CatalogId[] = [];

  for (const row of rows) {
    const id = readId(row, keys);
    if (id === null) {
      continue;
    }

    const key = getIdKey(id);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    ids.push(id);
  }

  return ids;
}

function readId(row: RawRow, keys: string[] = ["id"]): CatalogId | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" || typeof value === "number") {
      return value;
    }
  }

  return null;
}

function readString(
  row: RawRow,
  keys: string[],
  fallback = "",
): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return fallback;
}

function readNumber(
  row: RawRow,
  keys: string[],
  fallback = 0,
): number {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return fallback;
}

function readBoolean(
  row: RawRow,
  key: string,
  fallback: boolean,
): boolean {
  const value = row[key];

  if (typeof value === "boolean") {
    return value;
  }

  return fallback;
}

function buildLookupLabelMap(
  rows: RawRow[],
  labelKeys: string[] = ["name", "label", "title", "slug"],
): Map<string, string> {
  const labels = new Map<string, string>();

  for (const row of rows) {
    const id = readId(row);
    const label = readString(row, labelKeys);

    if (id === null || !label) {
      continue;
    }

    labels.set(getIdKey(id), label);
  }

  return labels;
}

function buildBrandMetaMap(rows: RawRow[]): Map<string, BrandMeta> {
  const brands = new Map<string, BrandMeta>();

  for (const row of rows) {
    const id = readId(row);
    const label = readString(row, [
      "name",
      "brand_name",
      "display_name",
      "label",
      "title",
      "marca",
      "nombre",
      "slug",
    ]);

    if (id === null || !label) {
      continue;
    }

    brands.set(getIdKey(id), {
      label,
      logoUrl: readString(row, [
        "logo_url",
        "brand_logo_url",
        "logo",
        "image_url",
        "secure_url",
        "src",
      ]),
    });
  }

  return brands;
}

function readRelatedLabel(
  row: RawRow,
  relationKeys: string[],
  labelsById: Map<string, string>,
  fallbackKeys: string[],
): string {
  const relationId = readId(row, relationKeys);
  if (relationId !== null) {
    const relatedLabel = labelsById.get(getIdKey(relationId));
    if (relatedLabel) {
      return relatedLabel;
    }
  }

  return readString(row, fallbackKeys);
}

function normalizeSettings(row: RawRow | null): CatalogSettings {
  if (!row) {
    return {
      businessName: DEFAULT_BUSINESS_NAME,
      adminLogoUrl: "",
      whatsappNumberE164: "",
      whatsappMessageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
      promoText: "",
      promoImageUrl: "",
    };
  }

  return {
    businessName: readString(row, ["business_name"], DEFAULT_BUSINESS_NAME),
    adminLogoUrl: readString(row, ["admin_logo_url", "logo_url", "logo"]),
    whatsappNumberE164: readString(row, ["whatsapp_number_e164"]),
    whatsappMessageTemplate: readString(
      row,
      ["whatsapp_message_template"],
      DEFAULT_WHATSAPP_TEMPLATE,
    ),
    promoText: readString(row, ["promo_text"]),
    promoImageUrl: readString(row, ["promo_image_url"]),
  };
}

function normalizePriceTiers(rows: RawRow[]): PriceTier[] {
  return rows
    .map((row) => ({
      minQty: readNumber(row, ["min_qty"], 0),
      unitPrice: readNumber(row, ["unit_price"], 0),
    }))
    .filter((tier) => tier.minQty > 0 && tier.unitPrice > 0)
    .sort((left, right) => left.minQty - right.minQty);
}

function normalizeImage(row: RawRow): CatalogImage | null {
  const id = readId(row);
  const url = readString(row, ["image_url", "url", "secure_url", "src"]);

  if (id === null || !url) {
    return null;
  }

  return {
    id,
    url,
    alt: readString(row, ["alt_text", "alt", "name"], "Imagen de producto"),
    isCover: readBoolean(row, "is_cover", false),
    sortOrder: readNumber(row, ["sort_order", "position"], 0),
  };
}

function normalizeVariantPrimaryImage(row: RawRow): CatalogImage | null {
  const variantId = readId(row);
  const url = readString(row, ["image_url", "url", "secure_url", "src"]);

  if (variantId === null || !url) {
    return null;
  }

  return {
    id: `variant-primary-${getIdKey(variantId)}`,
    url,
    alt: readString(row, ["alt_text", "alt", "name"], "Imagen de variante"),
    isCover: true,
    sortOrder: -1,
  };
}

function mergeImages(primary: CatalogImage | null, gallery: CatalogImage[]): CatalogImage[] {
  const merged = primary ? [primary, ...gallery] : [...gallery];
  const seenUrls = new Set<string>();

  return merged.filter((image) => {
    const key = image.url.trim().toLowerCase();
    if (!key || seenUrls.has(key)) {
      return false;
    }

    seenUrls.add(key);
    return true;
  });
}

function normalizeSize(
  variantSizeRow: RawRow,
  sizeRow?: RawRow,
): CatalogSize | null {
  const id =
    readId(variantSizeRow, ["size_id"]) ??
    (sizeRow ? readId(sizeRow) : null) ??
    readString(variantSizeRow, ["size_code"], "");

  const code =
    readString(variantSizeRow, ["size_code"]) ||
    (sizeRow ? readString(sizeRow, ["code", "name", "label"]) : "");

  if (id === null || !code) {
    return null;
  }

  const label =
    (sizeRow ? readString(sizeRow, ["name", "label"], code) : "") ||
    readString(variantSizeRow, ["size_label", "label"], code) ||
    code;

  return {
    id,
    code,
    label,
    sortOrder: readNumber(variantSizeRow, ["sort_order", "position"], 0),
  };
}

function normalizeProductType(row: RawRow): ProductType {
  const productType = readString(row, ["product_type"], "single");
  return productType === "bundle" ? "bundle" : "single";
}

function sortImages(images: CatalogImage[]): CatalogImage[] {
  return [...images].sort((left, right) => {
    if (left.isCover !== right.isCover) {
      return left.isCover ? -1 : 1;
    }
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }
    return getIdKey(left.id).localeCompare(getIdKey(right.id));
  });
}

function sortSizes(sizes: CatalogSize[]): CatalogSize[] {
  return [...sizes].sort((left, right) => {
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }
    return left.label.localeCompare(right.label);
  });
}

function buildProducts(
  productRows: RawRow[],
  productImageRows: RawRow[],
  variantRows: RawRow[],
  variantImageRows: RawRow[],
  variantSizeRows: RawRow[],
  sizeRows: RawRow[],
  brandRows: RawRow[],
  categoryRows: RawRow[],
): CatalogProduct[] {
  const sizeMap = new Map<string, RawRow>();
  const brandMetaById = buildBrandMetaMap(brandRows);
  const categoryLabels = buildLookupLabelMap(categoryRows, [
    "name",
    "category_name",
    "display_name",
    "label",
    "title",
    "categoria",
    "nombre",
    "slug",
  ]);

  for (const row of sizeRows) {
    const id = readId(row);
    if (id !== null) {
      sizeMap.set(getIdKey(id), row);
    }
  }

  const productImagesByProduct = new Map<string, CatalogImage[]>();
  const variantImagesByVariant = new Map<string, CatalogImage[]>();
  const variantSizesByVariant = new Map<string, CatalogSize[]>();

  for (const row of productImageRows) {
    const productId = readId(row, ["product_id", "catalog_product_id"]);
    const image = normalizeImage(row);

    if (productId === null || !image) {
      continue;
    }

    const key = getIdKey(productId);
    const current = productImagesByProduct.get(key) ?? [];
    current.push(image);
    productImagesByProduct.set(key, current);
  }

  for (const row of variantImageRows) {
    const variantId = readId(row, ["variant_id", "product_variant_id"]);
    const image = normalizeImage(row);

    if (variantId === null || !image) {
      continue;
    }

    const key = getIdKey(variantId);
    const current = variantImagesByVariant.get(key) ?? [];
    current.push(image);
    variantImagesByVariant.set(key, current);
  }

  for (const row of variantSizeRows) {
    if (!readBoolean(row, "is_active", true)) {
      continue;
    }

    const variantId = readId(row, ["variant_id", "product_variant_id"]);
    const sizeId = readId(row, ["size_id"]);
    const size = normalizeSize(
      row,
      sizeId !== null ? sizeMap.get(getIdKey(sizeId)) : undefined,
    );

    if (variantId === null || !size) {
      continue;
    }

    const key = getIdKey(variantId);
    const current = variantSizesByVariant.get(key) ?? [];
    current.push(size);
    variantSizesByVariant.set(key, current);
  }

  const variantsByProduct = new Map<string, CatalogVariant[]>();

  for (const row of variantRows) {
    if (!readBoolean(row, "is_active", true)) {
      continue;
    }

    const variantId = readId(row);
    const productId = readId(row, ["product_id"]);

    if (variantId === null || productId === null) {
      continue;
    }

    const key = getIdKey(productId);
    const variantKey = getIdKey(variantId);
    const current = variantsByProduct.get(key) ?? [];
    const primaryVariantImage = normalizeVariantPrimaryImage(row);

    current.push({
      id: variantId,
      productId,
      name: readString(row, ["name"], "Variante"),
      isActive: true,
      images: sortImages(
        mergeImages(
          primaryVariantImage,
          variantImagesByVariant.get(variantKey) ?? [],
        ),
      ),
      sizes: sortSizes(variantSizesByVariant.get(variantKey) ?? []),
      sortOrder: readNumber(row, ["sort_order", "position"], 0),
    });

    variantsByProduct.set(key, current);
  }

  const products = productRows
    .filter((row) => readBoolean(row, "is_active", true))
    .map((row) => {
      const id = readId(row);
      if (id === null) {
        return null;
      }

      const productKey = getIdKey(id);
      const brandId = readId(row, ["brand_id"]);
      const brandMeta =
        brandId !== null ? brandMetaById.get(getIdKey(brandId)) : undefined;
      const variants = (variantsByProduct.get(productKey) ?? [])
        .filter((variant) => variant.sizes.length > 0)
        .sort((left, right) => {
          if (left.sortOrder !== right.sortOrder) {
            return left.sortOrder - right.sortOrder;
          }
          return left.name.localeCompare(right.name);
        });

      if (!variants.length) {
        return null;
      }

      return {
        id,
        brand: brandMeta?.label || readString(row, ["brand", "brand_name", "marca"]),
        brandLogoUrl:
          brandMeta?.logoUrl ||
          readString(row, [
            "brand_logo_url",
            "brand_logo",
            "logo_url",
            "logo",
            "image_url",
          ]),
        category: readRelatedLabel(
          row,
          ["category_id"],
          categoryLabels,
          ["category", "category_name", "categoria"],
        ),
        name: readString(row, ["name"], "Producto"),
        description: readString(row, ["description"]),
        productType: normalizeProductType(row),
        isActive: true,
        images: sortImages(productImagesByProduct.get(productKey) ?? []),
        variants,
        sortOrder: readNumber(row, ["sort_order", "position"], 0),
      };
    });

  return products
    .filter((product): product is CatalogProduct => product !== null)
    .sort((left, right) => {
      if (left.sortOrder !== right.sortOrder) {
        return left.sortOrder - right.sortOrder;
      }
      return left.name.localeCompare(right.name);
    });
}

export async function getPublicCatalogData(): Promise<CatalogLoadResult> {
  try {
    const supabase = createPublicSupabaseClient();

    const [settingsResult, tiersResult, productsResult] = await Promise.all([
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("price_tiers").select("*").order("min_qty", { ascending: true }),
      supabase.from("products").select("*").eq("is_active", true),
    ]);

    const firstError =
      settingsResult.error ?? tiersResult.error ?? productsResult.error;

    if (firstError) {
      return {
        data: null,
        error: `No se pudo cargar el catálogo desde Supabase: ${firstError.message}`,
      };
    }

    const productRows = toRows(productsResult.data);
    const productIds = collectUniqueIds(productRows);
    const brandIds = collectUniqueIds(productRows, ["brand_id"]);
    const categoryIds = collectUniqueIds(productRows, ["category_id"]);

    const [
      productImagesResult,
      variantsResult,
      brandsResult,
      categoriesResult,
    ] = productIds.length
      ? await Promise.all([
          supabase.from("product_images").select("*").in("product_id", productIds),
          supabase
            .from("product_variants")
            .select("*")
            .in("product_id", productIds)
            .eq("is_active", true),
          brandIds.length
            ? supabase.from("brands").select("*").in("id", brandIds)
            : Promise.resolve({ data: [], error: null }),
          categoryIds.length
            ? supabase.from("categories").select("*").in("id", categoryIds)
            : Promise.resolve({ data: [], error: null }),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
        ];

    const secondError =
      productImagesResult.error ??
      variantsResult.error ??
      brandsResult.error ??
      categoriesResult.error;
    if (secondError) {
      return {
        data: null,
        error: `No se pudo cargar imágenes o variantes: ${secondError.message}`,
      };
    }

    const variantRows = toRows(variantsResult.data);
    const variantIds = collectUniqueIds(variantRows);

    const [variantImagesResult, variantSizesResult] = variantIds.length
      ? await Promise.all([
          supabase
            .from("product_variant_images")
            .select("*")
            .in("variant_id", variantIds),
          supabase.from("variant_sizes").select("*").in("variant_id", variantIds),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
        ];

    const thirdError = variantImagesResult.error ?? variantSizesResult.error;
    if (thirdError) {
      return {
        data: null,
        error: `No se pudo cargar tallas o imágenes por variante: ${thirdError.message}`,
      };
    }

    const variantSizeRows = toRows(variantSizesResult.data);
    const sizeIds = collectUniqueIds(variantSizeRows, ["size_id"]);

    const sizesResult = sizeIds.length
      ? await supabase.from("sizes").select("*").in("id", sizeIds)
      : { data: [], error: null };

    if (sizesResult.error) {
      return {
        data: null,
        error: `No se pudo cargar el catálogo de tallas: ${sizesResult.error.message}`,
      };
    }

    return {
      data: {
        settings: normalizeSettings(
          isRawRow(settingsResult.data) ? settingsResult.data : null,
        ),
        priceTiers: normalizePriceTiers(toRows(tiersResult.data)),
        products: buildProducts(
          productRows,
          toRows(productImagesResult.data),
          variantRows,
          toRows(variantImagesResult.data),
          variantSizeRows,
          toRows(sizesResult.data),
          toRows(brandsResult.data),
          toRows(categoriesResult.data),
        ),
      },
      error: null,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error desconocido cargando Supabase.";

    return {
      data: null,
      error: message,
    };
  }
}
