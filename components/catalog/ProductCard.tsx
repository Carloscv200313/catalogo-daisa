import Image from "next/image";
import { ChevronRight, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

import {
  getCoverImage,
  getDefaultVariant,
  type CatalogSize,
  type CatalogProduct,
  type CatalogVariant,
} from "@/lib/catalog";
import { formatAmount } from "@/lib/pricing";

export type QuickAddSelection = {
  product: CatalogProduct;
  variant: CatalogVariant;
  size: CatalogSize;
  quantity: number;
};

type ProductCardProps = {
  product: CatalogProduct;
  startingUnitPrice: number | null;
  onOpen: () => void;
  onQuickAdd?: (selection: QuickAddSelection) => void;
};

export default function ProductCard({
  product,
  startingUnitPrice,
  onOpen,
  onQuickAdd,
}: ProductCardProps) {
  const defaultVariant = getDefaultVariant(product);
  const coverImage = getCoverImage(product);
  const sizes =
    product.productType === "single"
      ? (defaultVariant?.sizes as CatalogSize[]) ?? []
      : [];

  const sizeCount = new Set(
    product.variants.flatMap((variant) =>
      variant.sizes.map((size: CatalogSize) => size.code.toUpperCase()),
    ),
  ).size;
  const variantCount = product.variants.length;
  const isBundle = product.productType === "bundle";
  const actionLabel = isBundle ? "Ver conjunto" : "Opciones";

  const handleQuickAdd = (e: React.MouseEvent, size: CatalogSize) => {
    e.stopPropagation();
    if (!defaultVariant || !onQuickAdd) return;
    onQuickAdd({
      product,
      variant: defaultVariant,
      size,
      quantity: 1,
    });
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-[var(--color-stroke)] bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg sm:rounded-[var(--radius-xl)]">
      <div
        className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--color-surface-strong)] cursor-pointer"
        onClick={onOpen}
      >
        {coverImage ? (
          <Image
            src={coverImage.url}
            alt={coverImage.alt || product.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[var(--color-muted)]">
            Imagen pendiente
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {isBundle && (
            <Badge variant="secondary" className="shadow-sm bg-white/95 backdrop-blur-md text-[0.7rem]">
              Conjunto
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex-1 space-y-1.5 cursor-pointer" onClick={onOpen}>
          {(product.brandLogoUrl || product.brand || product.category) && (
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {(product.brandLogoUrl || product.brand) && (
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-stroke)] bg-white px-2.5 py-1 shadow-sm">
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
                  {product.brand && (
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.22em] text-[var(--color-muted)]">
                      {product.brand}
                    </p>
                  )}
                </div>
              )}
              {product.category && (
                <Badge
                  variant="secondary"
                  className="bg-[var(--color-surface-strong)] text-[0.68rem] font-semibold text-[var(--color-foreground)]"
                >
                  {product.category}
                </Badge>
              )}
            </div>
          )}
          <h3 className="line-clamp-1 text-base font-bold tracking-tight text-[var(--color-foreground)] decoration-1 underline-offset-2 group-hover:underline sm:text-lg">
            {product.name}
          </h3>
          <p className="min-h-[5.25rem] whitespace-pre-line text-sm leading-relaxed text-[var(--color-muted)] line-clamp-4">
            {product.description ||
              (isBundle ? "Arma tu conjunto con tus diseños." : "Selecciona tu talla y agrega.")}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 pb-2">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              {sizeCount} tallas
            </span>
            {isBundle && (
              <>
                <span className="text-[var(--color-stroke)]">•</span>
                <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                  {variantCount} diseños
                </span>
              </>
            )}
          </div>
        </div>

        {/* Quick Add for Singles */}
        {!isBundle && sizes.length > 0 && onQuickAdd && (
          <div className="mb-4 mt-2">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-[var(--color-muted)] mb-2">
              Agregar rápido
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sizes.slice(0, 4).map((size) => (
                <button
                  key={size.code}
                  onClick={(e) => handleQuickAdd(e, size)}
                  className="flex h-9 min-w-[2.25rem] items-center justify-center rounded-md border border-[var(--color-stroke)] bg-white px-2 text-xs font-semibold text-[var(--color-foreground)] transition-all hover:border-[var(--color-foreground)] hover:bg-[var(--color-surface-strong)] active:scale-95"
                  title={`Añadir talla ${size.code}`}
                >
                  {size.label}
                </button>
              ))}
              {sizes.length > 4 && (
                <button
                  onClick={onOpen}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-stroke)] bg-gray-50 text-xs font-semibold text-[var(--color-muted)] transition-colors hover:bg-gray-100"
                >
                  <Plus className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-auto border-t border-[var(--color-stroke)] pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col">
              <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Desde
              </span>
              <span className="text-lg font-extrabold tracking-tight text-[var(--color-foreground)]">
                {startingUnitPrice ? formatAmount(startingUnitPrice) : "Consultar"}
              </span>
            </div>

            <Button
              size="sm"
              variant="secondary"
              onClick={onOpen}
              className="h-10 w-full gap-1 rounded-xl px-4 transition-colors hover:bg-[var(--color-foreground)] hover:text-white sm:h-9 sm:w-auto sm:rounded-full sm:pl-4 sm:pr-3.5"
            >
              <span className="font-semibold text-[0.8rem]">{actionLabel}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
