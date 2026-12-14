export type BillingTier = {
  from: number;
  price: number;
  upTo: number;
};

export type BillingEstimate = {
  count: number;
  monthly: number;
};

export const BILLING_TIERS: readonly BillingTier[] = [
  { from: 1, price: 4, upTo: 5 },
  { from: 6, price: 3, upTo: 10 },
  { from: 11, price: 2, upTo: 20 },
  { from: 21, price: 1, upTo: Number.POSITIVE_INFINITY },
] as const;

export type BillingBreakdownLine = {
  clients: number;
  price: number;
  subtotal: number;
  tier: BillingTier;
};

/** Reparte los clientes por tramo: cada línea es lo que aporta ese tramo al total. */
export function estimateBillingBreakdown(count: number): BillingBreakdownLine[] {
  const lines: BillingBreakdownLine[] = [];
  let previous = 0;
  let remaining = Math.max(0, Math.floor(count));
  for (const tier of BILLING_TIERS) {
    if (remaining <= 0) break;
    const clients = Math.min(remaining, tier.upTo - previous);
    lines.push({ clients, price: tier.price, subtotal: clients * tier.price, tier });
    remaining -= clients;
    previous = tier.upTo;
  }
  return lines;
}

/** Tramo en el que cae el cliente número `count` (el último que se cobra). */
export function activeBillingTier(count: number): BillingTier | null {
  const clients = Math.max(0, Math.floor(count));
  return BILLING_TIERS.find((tier) => clients >= tier.from && clients <= tier.upTo) ?? null;
}

/** Suma el precio de cada puesto: 1-5 a 4 €, 6-10 a 3 €, 11-20 a 2 € y el resto a 1 €. */
export function estimateBilling(count: number): BillingEstimate {
  const clients = Math.max(0, Math.floor(count));
  const monthly = estimateBillingBreakdown(clients).reduce((sum, line) => sum + line.subtotal, 0);
  return { count: clients, monthly };
}
