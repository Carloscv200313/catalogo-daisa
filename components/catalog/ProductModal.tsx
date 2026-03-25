"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

import {
  getDefaultVariant,
  getGalleryImages,
  getIdKey,
  type CatalogImage,
  type CatalogProduct,
  type CatalogSize,
  type CatalogVariant,
} from "@/lib/catalog";

export type ProductModalSelection = {
  product: CatalogProduct;
  variant: CatalogVariant;
  size: CatalogSize;
  quantity: number;
};

type ProductModalProps = {
  product: CatalogProduct;
  onClose: () => void;
  onAdd: (selection: ProductModalSelection) => void;
};

type ModalGalleryItem = {
  key: string;
  image: CatalogImage;
  variant: CatalogVariant | null;
};

function buildModalGallery(
  product: CatalogProduct,
  selectedVariant: CatalogVariant | null,
): ModalGalleryItem[] {
  if (product.productType !== "bundle") {
    return getGalleryImages(product, selectedVariant).map((image) => ({
      key: `product-${getIdKey(image.id)}`,
      image,
      variant: selectedVariant,
    }));
  }

  const gallery: ModalGalleryItem[] = [];
  const seenUrls = new Set<string>();

  const pushImages = (
    images: CatalogImage[],
    variant: CatalogVariant | null,
    prefix: string,
  ) => {
    for (const image of images) {
      const urlKey = image.url.trim().toLowerCase();
      if (!urlKey || seenUrls.has(urlKey)) {
        continue;
      }

      seenUrls.add(urlKey);
      gallery.push({
        key: `${prefix}-${getIdKey(image.id)}`,
        image,
        variant,
      });
    }
  };

  pushImages(product.images, null, "product");

  for (const variant of product.variants) {
    pushImages(variant.images, variant, `variant-${getIdKey(variant.id)}`);
  }

  if (!gallery.length) {
    pushImages(getGalleryImages(product, selectedVariant), selectedVariant, "fallback");
  }

  return gallery;
}

export default function ProductModal({
  product,
  onClose,
  onAdd,
}: ProductModalProps) {
  const defaultVariant = getDefaultVariant(product);
  const initialGallery = buildModalGallery(product, defaultVariant);
  const [selectedVariantKey, setSelectedVariantKey] = useState(
    defaultVariant ? getIdKey(defaultVariant.id) : "",
  );
  const [selectedSizeCode, setSelectedSizeCode] = useState(
    defaultVariant?.sizes[0]?.code ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImageKey, setActiveImageKey] = useState(initialGallery[0]?.key ?? "");

  const selectedVariant =
    product.productType === "single"
      ? defaultVariant
      : product.variants.find(
        (variant) => getIdKey(variant.id) === selectedVariantKey,
      ) ?? defaultVariant;
  const availableSizes = selectedVariant?.sizes ?? [];
  const selectedSize =
    availableSizes.find((size) => size.code === selectedSizeCode) ??
    availableSizes[0] ??
    null;
  const gallery = buildModalGallery(product, selectedVariant);
  const activeImageIndex = gallery.findIndex((item) => item.key === activeImageKey);
  const activeItem = gallery[activeImageIndex] ?? gallery[0] ?? null;
  const activeImage = activeItem?.image ?? null;

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const selectVariant = (variant: CatalogVariant, preferredImageKey?: string) => {
    setSelectedVariantKey(getIdKey(variant.id));
    setSelectedSizeCode(variant.sizes[0]?.code ?? "");

    if (preferredImageKey) {
      setActiveImageKey(preferredImageKey);
      return;
    }

    const variantGalleryItem = gallery.find(
      (item) => getIdKey(item.variant?.id ?? "") === getIdKey(variant.id),
    );

    if (variantGalleryItem) {
      setActiveImageKey(variantGalleryItem.key);
    }
  };

  const handleAdd = () => {
    if (!selectedVariant || !selectedSize) {
      return;
    }

    onAdd({
      product,
      variant: selectedVariant,
      size: selectedSize,
      quantity,
    });
  };

  const handleVariantChange = (variant: CatalogVariant) => {
    selectVariant(variant);
  };

  const handleGallerySelect = (item: ModalGalleryItem) => {
    setActiveImageKey(item.key);

    if (item.variant && product.productType === "bundle") {
      selectVariant(item.variant, item.key);
    }
  };

  const navigateGallery = (direction: "prev" | "next") => {
    if (!gallery.length) {
      return;
    }

    const fallbackIndex = activeImageIndex >= 0 ? activeImageIndex : 0;
    const nextIndex =
      direction === "prev"
        ? fallbackIndex === 0
          ? gallery.length - 1
          : fallbackIndex - 1
        : fallbackIndex === gallery.length - 1
          ? 0
          : fallbackIndex + 1;

    const nextItem = gallery[nextIndex];
    if (nextItem) {
      handleGallerySelect(nextItem);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 px-0 backdrop-blur-md transition-opacity sm:items-center sm:px-4 sm:py-5">
      <button
        type="button"
        aria-label="Cerrar modal"
        onClick={onClose}
        className="absolute inset-0 w-full h-full cursor-default outline-none"
      />

      <div
        className="relative z-10 grid h-[92svh] max-h-[92svh] w-full max-w-5xl gap-0 overflow-hidden rounded-t-[2rem] bg-white shadow-2xl animate-in slide-in-from-bottom duration-300 sm:h-auto sm:max-h-[92vh] sm:rounded-[2rem] lg:grid-cols-[1.1fr_1fr]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 shadow-sm border border-[var(--color-stroke)] text-gray-700 hover:bg-white backdrop-blur-md outline-none transition-transform hover:scale-105"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col gap-4 border-b border-[var(--color-stroke)] bg-[var(--color-surface-strong)] p-3 sm:p-6 lg:border-b-0 lg:border-r lg:bg-[var(--color-surface)]">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-[var(--color-surface-strong)] lg:aspect-square">
            {activeImage ? (
              <Image
                key={`${getIdKey(selectedVariant?.id ?? product.id)}-${getIdKey(activeImage.id)}`}
                src={activeImage.url}
                alt={activeImage.alt || product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[var(--color-muted)]">
                Sin imágenes para esta selección
              </div>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => navigateGallery("prev")}
                  className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-sm text-gray-800 backdrop-blur-md hover:bg-white transition-all hover:scale-105"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateGallery("next")}
                  className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-sm text-gray-800 backdrop-blur-md hover:bg-white transition-all hover:scale-105"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {gallery.map((item, index) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleGallerySelect(item)}
                  className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all ${index === activeImageIndex
                      ? "border-[var(--color-foreground)] opacity-100 ring-2 ring-white/50"
                      : "border-transparent opacity-50 hover:opacity-100 hover:border-gray-300"
                    }`}
                >
                  <Image
                    src={item.image.url}
                    alt={item.image.alt || `${product.name} ${index + 1}`}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hide-scrollbar flex max-h-full flex-col overflow-y-auto bg-white px-4 py-5 sm:p-8 lg:p-10">
          <div className="flex flex-wrap gap-2 mb-4">
            <Badge className="bg-[var(--color-surface-strong)] text-[var(--color-foreground)] border-0">
              {product.productType === "bundle" ? "Conjunto" : "Polo único"}
            </Badge>
            {product.category && (
              <Badge className="bg-[var(--color-surface-strong)] text-[var(--color-foreground)] border-0">
                {product.category}
              </Badge>
            )}
            {(product.brandLogoUrl || product.brand) && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-stroke)] bg-white px-3 py-1.5 text-sm font-medium text-[var(--color-foreground)] shadow-sm">
                {product.brandLogoUrl && (
                  <span className="relative h-5 w-5 overflow-hidden rounded-full bg-white">
                    <Image
                      src={product.brandLogoUrl}
                      alt={product.brand ? `Logo de ${product.brand}` : "Logo de marca"}
                      fill
                      sizes="20px"
                      className="object-contain"
                    />
                  </span>
                )}
                {product.brand && <span>{product.brand}</span>}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-[var(--color-foreground)] md:text-4xl mb-3">
              {product.name}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-muted)] md:text-base">
              {product.description ||
                "Configura la selección y agrega este producto al carrito. El precio final se calcula con el total global del pedido."}
            </p>
          </div>

          <div className="flex-1 mt-8 mb-6">
            {product.productType === "bundle" && (
              <section className="mb-8">
                <div className="mb-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-muted)]">
                    Diseño
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {product.variants.map((variant) => {
                    const isSelected =
                      getIdKey(variant.id) === getIdKey(selectedVariant?.id ?? "");

                    return (
                      <button
                        key={getIdKey(variant.id)}
                        type="button"
                        onClick={() => handleVariantChange(variant)}
                        className={`rounded-xl border p-4 text-left transition-all ${isSelected
                            ? "border-[var(--color-foreground)] border-2 bg-[var(--color-surface-strong)] shadow-sm"
                            : "border-[var(--color-stroke)] hover:bg-[var(--color-surface-strong)] hover:border-gray-300"
                          }`}
                      >
                        <p className={`text-sm ${isSelected ? "font-bold" : "font-semibold"} text-[var(--color-foreground)] line-clamp-2`}>
                          {variant.name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="mb-4">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Talla
              </h3>

              {availableSizes.length ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {availableSizes.map((size) => {
                    const isSelected = size.code === selectedSize?.code;

                    return (
                      <button
                        key={`${getIdKey(size.id)}-${size.code}`}
                        type="button"
                        onClick={() => setSelectedSizeCode(size.code)}
                        className={`rounded-xl border py-3.5 flex items-center justify-center text-sm font-bold transition-all ${isSelected
                            ? "border-[var(--color-foreground)] border-2 bg-[var(--color-foreground)] text-white shadow-md scale-[1.02]"
                            : "border-[var(--color-stroke)] text-[var(--color-foreground)] hover:bg-[var(--color-surface-strong)] hover:border-gray-400"
                          }`}
                      >
                        {size.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--color-stroke)] bg-[var(--color-surface-strong)] p-6 text-sm text-[var(--color-muted)] text-center font-medium">
                  Esta variante no tiene tallas configuradas.
                </div>
              )}
            </section>
          </div>

          <div className="sticky bottom-0 mt-auto border-t border-[var(--color-stroke)] bg-white pt-5 pb-4 shadow-[0_-20px_20px_-20px_white] sm:pb-0">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex h-12 w-full items-center overflow-hidden rounded-xl border border-[var(--color-stroke)] bg-[var(--color-surface-strong)] sm:h-14 sm:w-36 sm:min-w-[120px]">
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  className="flex flex-1 h-full items-center justify-center text-gray-500 hover:text-[var(--color-foreground)] hover:bg-gray-200 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex flex-1 h-full items-center justify-center text-base font-extrabold text-[var(--color-foreground)] bg-white border-x border-[var(--color-stroke)] shadow-sm">
                  {quantity}
                </div>
                <button
                  type="button"
                  onClick={() => setQuantity((current) => current + 1)}
                  className="flex flex-1 h-full items-center justify-center text-gray-500 hover:text-[var(--color-foreground)] hover:bg-gray-200 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Button
                size="lg"
                className="h-12 w-full rounded-xl text-sm font-bold tracking-wide shadow-lg sm:h-14 sm:flex-1 sm:text-base"
                onClick={handleAdd}
                disabled={!selectedVariant || !selectedSize}
              >
                Agregar <span className="hidden sm:inline-block ml-1">al carrito</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
