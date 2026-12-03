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

/** Suma el precio de cada puesto: 1-5 a 4 €, 6-10 a 3 €, 11-20 a 2 € y el resto a 1 €. */
export function estimateBilling(count: number): BillingEstimate {
  const clients = Math.max(0, Math.floor(count));
  let monthly = 0;
  let previous = 0;
  let remaining = clients;
  for (const tier of BILLING_TIERS) {
    const width = Math.min(remaining, tier.upTo - previous);
    monthly += width * tier.price;
    remaining -= width;
    previous = tier.upTo;
    if (remaining <= 0) break;
  }
  return { count: clients, monthly };
}
