"use client";

import Image from "next/image";
import { useDeferredValue, useState } from "react";
import { Search, ShoppingBag, X } from "lucide-react";

import ProductCard, { type QuickAddSelection } from "@/components/catalog/ProductCard";
import ProductModal, {
  type ProductModalSelection,
} from "@/components/catalog/ProductModal";
import CartDrawer, {
  type CartDrawerItem,
} from "@/components/cart/CartDrawer";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  getIdKey,
  type CatalogData,
  type CatalogId,
  type CatalogProduct,
  type ProductType,
} from "@/lib/catalog";
import { calculatePricing, formatAmount, getNextTier } from "@/lib/pricing";

type ProductFilter = "all" | ProductType;

type CartItem = CartDrawerItem & {
  productId: CatalogId;
  variantId: CatalogId;
};

const PRODUCT_FILTERS: Array<{
  id: ProductFilter;
  label: string;
}> = [
    { id: "all", label: "Colección" },
    { id: "single", label: "Polos" },
    { id: "bundle", label: "Conjuntos" },
  ];

function buildLineId(
  productId: CatalogId,
  variantId: CatalogId,
  sizeCode: string,
): string {
  return `${getIdKey(productId)}::${getIdKey(variantId)}::${sizeCode.toLowerCase()}`;
}

type ProductGridProps = {
  data: CatalogData;
};

export default function ProductGrid({ data }: ProductGridProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(
    null,
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
  });
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const promoText =
    data.settings.promoText ||
    "Promociones activas en base a la cantidad de polos que lleves.";
  const startingUnitPrice = data.priceTiers[0]?.unitPrice ?? null;
  const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const pricing = calculatePricing(totalQty, data.priceTiers);
  const nextTier = getNextTier(totalQty, data.priceTiers);
  const canCheckout =
    cartItems.length > 0 &&
    Boolean(pricing.appliedTier) &&
    Boolean(data.settings.whatsappNumberE164);
  const catalogNotice = !data.priceTiers.length
    ? "Falta configurar price_tiers para calcular precios."
    : !data.settings.whatsappNumberE164
      ? "Falta configurar el número de WhatsApp en settings."
      : null;

  const filteredProducts = data.products.filter((product) => {
    if (filter !== "all" && product.productType !== filter) {
      return false;
    }

    if (!deferredQuery) {
      return true;
    }

    const searchableText = [
      product.brand,
      product.category,
      product.name,
      product.description,
      ...product.variants.map((variant) => variant.name),
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(deferredQuery);
  });

  const handleAddToCart = (selection: ProductModalSelection | QuickAddSelection) => {
    const lineId = buildLineId(
      selection.product.id,
      selection.variant.id,
      selection.size.code,
    );

    setCartItems((current) => {
      const existingLine = current.find((item) => item.id === lineId);
      if (!existingLine) {
        return [
          ...current,
          {
            id: lineId,
            productId: selection.product.id,
            variantId: selection.variant.id,
            brandName: selection.product.brand,
            productName: selection.product.name,
            variantName: selection.variant.name,
            sizeCode: selection.size.code,
            quantity: selection.quantity,
          },
        ];
      }
      return current.map((item) =>
        item.id === lineId
          ? { ...item, quantity: item.quantity + selection.quantity }
          : item,
      );
    });

    setSubmitError(null);
    setSelectedProduct(null);
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (lineId: string, nextQuantity: number) => {
    if (nextQuantity <= 0) {
      setCartItems((current) => current.filter((item) => item.id !== lineId));
      return;
    }
    setCartItems((current) =>
      current.map((item) =>
        item.id === lineId ? { ...item, quantity: nextQuantity } : item,
      ),
    );
  };

  const handleRemoveItem = (lineId: string) => {
    setCartItems((current) => current.filter((item) => item.id !== lineId));
  };

  const handleSubmitOrder = async () => {
    if (!canCheckout || isSubmittingOrder) {
      return;
    }

    setIsSubmittingOrder(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            product_id: item.productId,
            variant_id: item.variantId,
            size_code: item.sizeCode,
            quantity: item.quantity,
          })),
          customer,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        whatsapp_url?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || "No se pudo generar el pedido.");
      }
      if (!payload.whatsapp_url) {
        throw new Error("La API no devolvió la URL de WhatsApp.");
      }

      window.location.href = payload.whatsapp_url;
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "No se pudo enviar el pedido.",
      );
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <>
      <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-28 sm:px-6 sm:pb-32 lg:px-8">
        {/* Modern Nav */}
        <header className="sticky top-0 z-30 bg-[var(--color-background)] pt-3 pb-2 sm:pt-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-stroke)] bg-white/70 px-3 py-2.5 shadow-sm backdrop-blur-xl transition-all sm:gap-4 sm:px-6 sm:py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-white font-bold text-xl shadow-inner sm:h-14 sm:w-14">
                {data.settings.adminLogoUrl ? (
                  <Image
                    src={data.settings.adminLogoUrl}
                    alt={`Logo de ${data.settings.businessName}`}
                    width={56}
                    height={56}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  data.settings.businessName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <h1 className="max-w-[8.5rem] truncate text-sm font-extrabold tracking-tight text-[var(--color-foreground)] leading-none sm:mb-0.5 sm:max-w-none sm:text-lg">
                  {data.settings.businessName}
                </h1>
                <p className="text-[0.62rem] font-medium uppercase tracking-[0.18em] text-[var(--color-muted)] sm:text-[0.65rem] sm:tracking-[0.2em]">
                  Catálogo
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              onClick={() => setIsCartOpen(true)}
              className="h-10 gap-2 rounded-xl px-2.5 pr-1.5 sm:gap-3 sm:px-4 lg:h-11"
            >
              <span className="text-sm font-semibold tracking-wide flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline-block">Mi Carrito</span>
              </span>
              <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-white text-xs font-bold text-[var(--color-foreground)] shadow-sm lg:h-8 lg:w-8 lg:text-sm">
                {totalQty}
                {totalQty > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-foreground)] opacity-50"></span>
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--color-foreground)] border-2 border-white"></span>
                  </span>
                )}
              </span>
            </Button>
          </div>
        </header>

        {catalogNotice && (
          <section className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 shadow-sm flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100/50 text-red-600 shrink-0 font-bold">!</span>
            {catalogNotice}
          </section>
        )}

        {/* Hero Section */}
        <section className="mt-6 grid gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-[1.2fr_1fr] animate-in fade-in duration-500 fill-mode-both">
          {/* Main Hero Card */}
          <div className="relative flex flex-col justify-center overflow-hidden rounded-[2rem] border border-[var(--color-stroke)] bg-white p-5 shadow-sm sm:p-10">
            <div className="absolute -top-32 -right-32 w-96 h-96 bg-[var(--color-surface-strong)] rounded-full mix-blend-multiply opacity-50 pointer-events-none" />

            <div className="relative z-10">
              <Badge variant="secondary" className="mb-6 bg-[var(--color-surface-strong)] px-3 py-1 text-[var(--color-foreground)] shadow-sm">
                Envío a todo el país
              </Badge>

              <h2 className="max-w-xl text-[2.35rem] font-extrabold tracking-tight text-[var(--color-foreground)] leading-[1.02] sm:text-5xl sm:leading-[1.05] lg:text-6xl">
                Viste con <br />
                <span className="text-[var(--color-muted)] font-medium">autenticidad.</span>
              </h2>

              <p className="mt-5 max-w-md text-sm leading-relaxed text-[var(--color-muted)] sm:mt-6 sm:text-base">
                Descubre nuestra última colección con descuentos exclusivos según la cantidad que lleves.
              </p>
            </div>

            <div className="relative z-10 mt-8 sm:mt-10">
              <Button
                size="lg"
                className="h-12 w-full rounded-xl text-sm font-bold shadow-md sm:w-auto"
                onClick={() => {
                  document.getElementById("catalog-products")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Explorar Colección
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:gap-6">
            {/* Promo Image & Text */}
            <div className="relative min-h-[180px] flex-1 overflow-hidden rounded-[2rem] border border-[var(--color-stroke)] bg-white shadow-sm group sm:min-h-[220px]">
              {data.settings.promoImageUrl ? (
                <>
                  <Image
                    src={data.settings.promoImageUrl}
                    alt="Promo destacada"
                    fill
                    sizes="(max-width: 1024px) 100vw, 400px"
                    className="object-cover transition-transform duration-1000 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6">
                    <Badge className="bg-white/20 hover:bg-white/30 text-white border-0 backdrop-blur-md mb-3">Promoción</Badge>
                    <p className="whitespace-pre-line text-base font-bold leading-snug text-white drop-shadow-md sm:text-lg">
                      {promoText}
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col justify-center p-8 bg-[var(--color-accent)] text-white">
                  <Badge className="w-max mb-4 bg-white/10 text-white border-0">Aprovecha hoy</Badge>
                  <p className="whitespace-pre-line text-xl font-semibold leading-tight sm:text-2xl">
                    {promoText}
                  </p>
                </div>
              )}
            </div>

            {/* Scale Pricing */}
            <div className="rounded-[2rem] border border-[var(--color-stroke)] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                  Escala de Precios
                </h3>
                {totalQty > 0 && (
                  <Badge className="bg-[var(--color-surface-strong)] text-[var(--color-foreground)] border-0">
                    Llevas {totalQty} uds
                  </Badge>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {data.priceTiers.length ? (
                  data.priceTiers.map((tier) => {
                    const isApplied =
                      pricing.appliedTier?.minQty === tier.minQty &&
                      pricing.appliedTier?.unitPrice === tier.unitPrice;

                    return (
                      <div
                        key={`${tier.minQty}-${tier.unitPrice}`}
                        className={`flex items-center justify-between rounded-xl px-4 py-2.5 transition-colors ${isApplied
                          ? "bg-[var(--color-foreground)] text-white shadow-sm"
                          : "bg-[var(--color-surface-strong)] text-[var(--color-foreground)] hover:bg-gray-200/50"
                          }`}
                      >
                        <p className={`text-sm ${isApplied ? "font-semibold" : "font-medium"}`}>
                          +{tier.minQty} ud
                        </p>
                        <p className="text-sm font-bold tracking-tight">
                          {formatAmount(tier.unitPrice)}
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-[var(--color-muted)]">Cargando promos...</p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Unified Search & Filters */}
        <section
          id="catalog-products"
          className="mt-16 mb-8 animate-in fade-in duration-700 delay-150 fill-mode-both"
        >
          <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="w-full text-2xl font-extrabold tracking-tight text-[var(--color-foreground)] sm:w-auto">
              Nuestros Productos
            </h2>

            <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
              {/* Search */}
              <div className="relative w-full group sm:w-64">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-[var(--color-foreground)] transition-colors" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar estilo..."
                  className="w-full h-10 rounded-xl bg-[var(--color-surface-strong)] pl-10 pr-10 text-sm font-medium outline-none transition-all focus:bg-white focus:ring-2 focus:ring-[var(--color-foreground)] focus:ring-offset-0 border border-transparent"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[var(--color-foreground)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filters */}
              <div className="flex w-full overflow-x-auto rounded-xl bg-[var(--color-surface-strong)] p-1 sm:w-auto">
                {PRODUCT_FILTERS.map((option) => {
                  const isActive = option.id === filter;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setFilter(option.id)}
                      className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all sm:flex-none ${isActive
                        ? "bg-white text-[var(--color-foreground)] shadow-sm"
                        : "text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                        }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Product Grid */}
        <section className="animate-in fade-in duration-700 delay-300 fill-mode-both">
          {filteredProducts.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={getIdKey(product.id)}
                  product={product}
                  startingUnitPrice={startingUnitPrice}
                  onOpen={() => setSelectedProduct(product)}
                  onQuickAdd={handleAddToCart}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-[var(--color-stroke)] bg-[var(--color-surface-strong)] py-24 text-center">
              <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                <ShoppingBag className="w-8 h-8 text-[var(--color-muted)]" />
              </div>
              <h3 className="text-lg font-bold text-[var(--color-foreground)]">Sin resultados</h3>
              <p className="mt-2 text-sm text-[var(--color-muted)] max-w-sm">
                No encontramos productos que coincidan con tu búsqueda.
              </p>
              <Button
                variant="outline"
                className="mt-6 rounded-xl"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Limpiar filtros
              </Button>
            </div>
          )}
        </section>
      </main>

      {/* Floating Checkout Mobile Button */}
      {cartItems.length > 0 && !isCartOpen && (
        <div className="fixed inset-x-3 bottom-3 z-40 md:hidden animate-in slide-in-from-bottom duration-300">
          <Button
            variant="primary"
            className="flex h-14 w-full items-center justify-between rounded-2xl bg-[var(--color-foreground)] px-4 text-sm tracking-wide shadow-xl"
            onClick={() => setIsCartOpen(true)}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-white font-bold text-xs">
                {totalQty}
              </div>
              <span className="font-semibold text-white">Ver carrito</span>
            </div>
            <span className="font-bold text-white">{formatAmount(pricing.totalAmountEstimate)}</span>
          </Button>
        </div>
      )}

      {/* Modals & Drawers */}
      {selectedProduct && (
        <ProductModal
          key={getIdKey(selectedProduct.id)}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAdd={handleAddToCart}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        customer={customer}
        totalQty={pricing.totalQty}
        unitPriceApplied={pricing.unitPriceApplied}
        totalAmountEstimate={pricing.totalAmountEstimate}
        appliedTier={pricing.appliedTier}
        nextTier={nextTier}
        isSubmitting={isSubmittingOrder}
        canCheckout={canCheckout}
        error={submitError}
        onClose={() => setIsCartOpen(false)}
        onCustomerChange={(field, value) =>
          setCustomer((current) => ({ ...current, [field]: value }))
        }
        onUpdateQuantity={handleUpdateQuantity}
        onRemove={handleRemoveItem}
        onSubmit={handleSubmitOrder}
      />
    </>
  );
}
