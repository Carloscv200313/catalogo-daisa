import { X, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import type { PriceTier } from "@/lib/pricing";
import { formatAmount } from "@/lib/pricing";
import { Button } from "@/components/ui/Button";

export type CartDrawerItem = {
  id: string;
  brandName?: string;
  productName: string;
  variantName: string;
  sizeCode: string;
  quantity: number;
};

type CartDrawerProps = {
  isOpen: boolean;
  items: CartDrawerItem[];
  customer: {
    name: string;
    phone: string;
  };
  totalQty: number;
  unitPriceApplied: number;
  totalAmountEstimate: number;
  appliedTier: PriceTier | null;
  nextTier: PriceTier | null;
  isSubmitting: boolean;
  canCheckout: boolean;
  error: string | null;
  onClose: () => void;
  onCustomerChange: (field: "name" | "phone", value: string) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  onSubmit: () => void;
};

function getProgress(totalQty: number, nextTier: PriceTier | null): number {
  if (totalQty <= 0) {
    return 0;
  }

  if (!nextTier) {
    return 100;
  }

  return Math.min(100, Math.max(6, (totalQty / nextTier.minQty) * 100));
}

function getVariantLabel(variantName: string): string {
  if (variantName.trim().toLowerCase() === "único") {
    return "Selección única";
  }

  return variantName;
}

export default function CartDrawer({
  isOpen,
  items,
  customer,
  totalQty,
  unitPriceApplied,
  totalAmountEstimate,
  appliedTier,
  nextTier,
  isSubmitting,
  canCheckout,
  error,
  onClose,
  onCustomerChange,
  onUpdateQuantity,
  onRemove,
  onSubmit,
}: CartDrawerProps) {
  const progress = getProgress(totalQty, nextTier);

  return (
    <div
      className={`fixed inset-0 z-50 transition-all duration-300 ${isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
    >
      <button
        type="button"
        aria-label="Cerrar carrito"
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-300 cursor-default ${isOpen ? "opacity-100" : "opacity-0"
          }`}
      />

      <aside
        className={`absolute right-0 top-0 flex h-full w-full sm:max-w-md lg:max-w-[480px] flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? "translate-x-0" : "translate-x-full"
          }`}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--color-stroke)] bg-white px-4 py-4 shadow-sm sm:px-6 sm:py-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[var(--color-foreground)] sm:text-2xl">
              Tu Carrito
            </h2>
            <p className="text-sm text-[var(--color-muted)] font-medium mt-1">
              {totalQty} {totalQty === 1 ? "artículo" : "artículos"} seleccionados
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-surface-strong)] border border-[var(--color-stroke)] text-[var(--color-muted)] hover:bg-[var(--color-foreground)] hover:text-white hover:border-transparent transition-all shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="hide-scrollbar flex-1 overflow-y-auto bg-[var(--background)] px-4 py-4 sm:px-6 sm:py-6">
          {/* Promo Section */}
          <section className="mb-6 rounded-2xl border border-[var(--color-stroke)] bg-white p-4 shadow-sm sm:mb-8 sm:p-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[var(--color-muted)] mb-1.5">
                  Total estimado
                </p>
                <p className="text-4xl font-extrabold tracking-tight text-[var(--color-foreground)] sm:text-5xl">
                  {formatAmount(totalAmountEstimate)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[var(--color-muted)] font-bold text-xs uppercase tracking-wider">
                  {nextTier
                    ? `Faltan ${Math.max(nextTier.minQty - totalQty, 0)} uds para promo`
                    : totalQty
                      ? "¡Máximo descuento!"
                      : "Agrega productos"}
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-strong)] shadow-inner">
                <div
                  className="h-full rounded-full bg-[var(--color-foreground)] transition-all duration-700 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-5 grid gap-4 border-t border-[var(--color-stroke)] pt-4 sm:grid-cols-2 sm:items-center">
                <div className="flex-1">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-[var(--color-muted)] mb-1">Unitario</p>
                  <p className="text-xl font-bold text-[var(--color-foreground)] bg-[var(--color-surface-strong)] inline-block px-2.5 py-0.5 rounded-lg shadow-sm">
                    {appliedTier ? formatAmount(unitPriceApplied) : "---"}
                  </p>
                </div>
                {nextTier && (
                  <div className="flex-1 text-left sm:text-right">
                    <p className="text-[0.65rem] font-bold uppercase tracking-wider text-[var(--color-muted)] mb-1">Próximo</p>
                    <p className="text-xl font-bold text-gray-400">
                      {formatAmount(nextTier.unitPrice)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Cart Items */}
          <section className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-muted)]">
                Detalle
              </h3>
            </div>

            {!items.length ? (
              <div className="rounded-2xl border border-dashed border-[var(--color-stroke)] bg-[var(--color-surface-strong)] px-5 py-10 flex flex-col items-center text-center">
                <div className="bg-white p-3 rounded-full shadow-sm mb-4 border border-[var(--color-stroke)]">
                  <ShoppingBag className="w-6 h-6 text-gray-300" />
                </div>
                <p className="text-sm font-bold text-[var(--color-foreground)] mb-1">Carrito vacío</p>
                <p className="text-xs text-[var(--color-muted)]">Aún no has agregado nada al carrito.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[var(--color-stroke)] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        {item.brandName && (
                          <p className="mb-1 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-[var(--color-muted)]">
                            {item.brandName}
                          </p>
                        )}
                        <h4 className="text-lg font-bold text-[var(--color-foreground)] line-clamp-1 leading-tight mb-1">
                          {item.productName}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--color-muted)]">
                            {getVariantLabel(item.variantName)}
                          </span>
                          <span className="text-[var(--color-stroke)]">•</span>
                          <span className="text-xs font-bold text-[var(--color-foreground)] bg-[var(--color-surface-strong)] px-2 py-0.5 rounded-md">
                            {item.sizeCode}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="p-2 -mr-2 text-[var(--color-muted)] hover:bg-red-50 hover:text-red-600 rounded-xl transition-all"
                        title="Eliminar"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--color-stroke)] pt-4 mt-1">
                      <div className="inline-flex items-center rounded-xl border border-[var(--color-stroke)] bg-[var(--color-surface-strong)] p-1 h-10 overflow-hidden shadow-inner w-32">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          className="flex h-full flex-1 items-center justify-center text-gray-500 hover:text-[var(--color-foreground)] hover:bg-gray-200 transition-colors rounded-lg"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <div className="w-10 bg-white h-full flex items-center justify-center text-sm font-extrabold text-[var(--color-foreground)] border-x border-[var(--color-stroke)] shadow-sm">
                          {item.quantity}
                        </div>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          className="flex h-full flex-1 items-center justify-center text-gray-500 hover:text-[var(--color-foreground)] hover:bg-gray-200 transition-colors rounded-lg"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <span className="text-[0.7rem] font-bold uppercase tracking-wider text-[var(--color-muted)]">
                        {item.quantity} {item.quantity === 1 ? 'ud' : 'uds'}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Form */}
          {items.length > 0 && (
            <section className="rounded-2xl border border-[var(--color-stroke)] bg-white p-4 shadow-sm sm:p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-foreground)] mb-1">
                Tus Datos
              </h3>
              <p className="text-[0.8rem] text-[var(--color-muted)] mb-5">
                Para agilizar tu pedido vía WhatsApp.
              </p>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-widest text-[var(--color-foreground)]"
                  >
                    Nombre (Opcional)
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={customer.name}
                    onChange={(event) => onCustomerChange("name", event.target.value)}
                    className="w-full h-12 rounded-xl border border-[var(--color-stroke)] bg-[var(--color-surface-strong)] px-4 text-sm font-medium text-[var(--color-foreground)] outline-none focus:bg-white focus:border-[var(--color-foreground)] focus:ring-1 focus:ring-[var(--color-foreground)] transition-all placeholder:text-gray-400 placeholder:font-normal shadow-sm"
                    placeholder="Ej. Juan Pérez"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-widest text-[var(--color-foreground)]"
                  >
                    Teléfono (Opcional)
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    value={customer.phone}
                    onChange={(event) => onCustomerChange("phone", event.target.value)}
                    className="w-full h-12 rounded-xl border border-[var(--color-stroke)] bg-[var(--color-surface-strong)] px-4 text-sm font-medium text-[var(--color-foreground)] outline-none focus:bg-white focus:border-[var(--color-foreground)] focus:ring-1 focus:ring-[var(--color-foreground)] transition-all placeholder:text-gray-400 placeholder:font-normal shadow-sm"
                    placeholder="Ej. 999 888 777"
                  />
                </div>
              </div>
            </section>
          )}

          {error && (
            <div className="mt-5 rounded-xl bg-red-50/80 px-4 py-3 text-sm text-red-600 border border-red-200 font-bold shadow-sm backdrop-blur-sm">
              {error}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="border-t border-[var(--color-stroke)] bg-white/90 px-4 py-4 shadow-[0_-20px_40px_rgba(0,0,0,0.05)] backdrop-blur-xl sm:px-6 sm:py-5">
          <Button
            size="lg"
            className="h-12 w-full rounded-xl text-sm font-extrabold tracking-wide shadow-lg hover:-translate-y-0.5 sm:h-14 sm:text-base"
            onClick={onSubmit}
            disabled={!canCheckout || isSubmitting}
          >
            {isSubmitting ? "Generando WhatsApp..." : "Enviar Pedido por WhatsApp"}
          </Button>
        </div>
      </aside>
    </div>
  );
}
