export type PriceTier = {
  minQty: number;
  unitPrice: number;
};

export type PricingSummary = {
  totalQty: number;
  appliedTier: PriceTier | null;
  unitPriceApplied: number;
  totalAmountEstimate: number;
};

export function getTier(totalQty: number, tiers: PriceTier[]): PriceTier | null {
  if (totalQty <= 0 || !tiers.length) {
    return null;
  }

  return [...tiers]
    .sort((left, right) => left.minQty - right.minQty)
    .filter((tier) => tier.minQty <= totalQty)
    .at(-1) ?? null;
}

export function getNextTier(
  totalQty: number,
  tiers: PriceTier[],
): PriceTier | null {
  return [...tiers]
    .sort((left, right) => left.minQty - right.minQty)
    .find((tier) => tier.minQty > totalQty) ?? null;
}

export function calculatePricing(
  totalQty: number,
  tiers: PriceTier[],
): PricingSummary {
  const appliedTier = getTier(totalQty, tiers);
  const unitPriceApplied = appliedTier?.unitPrice ?? 0;

  return {
    totalQty,
    appliedTier,
    unitPriceApplied,
    totalAmountEstimate: totalQty * unitPriceApplied,
  };
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
