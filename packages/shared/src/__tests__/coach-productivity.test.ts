import { jacksonPollock3 } from '../anthropometry/body-fat';
import { activeBillingTier, BILLING_TIERS, estimateBilling, estimateBillingBreakdown } from '../billing/pricing-tier';
import { fatigueFromSleep, isHighMorningCheckin, isRiskClient } from '../triage/thresholds';

describe('coach productivity rules', () => {
  it('flags a poor night as high fatigue and a quiet client as risk', () => {
    expect(fatigueFromSleep(1)).toBe(5);
    expect(isHighMorningCheckin({ fatigue: fatigueFromSleep(2), pain: null })).toBe(true);
    expect(isHighMorningCheckin({ fatigue: 2, pain: 4 })).toBe(true);
    expect(isRiskClient({ adherence: 0.4, inactiveDays: 1 })).toBe(true);
    expect(isRiskClient({ adherence: 0.8, inactiveDays: 1 })).toBe(false);
  });

  it('charges each client at the price of their slot', () => {
    expect(BILLING_TIERS.map((tier) => [tier.from, tier.price, tier.upTo])).toEqual([
      [1, 4, 5],
      [6, 3, 10],
      [11, 2, 20],
      [21, 1, Number.POSITIVE_INFINITY],
    ]);
    expect(estimateBilling(0)).toEqual({ count: 0, monthly: 0 });
    expect(estimateBilling(3).monthly).toBe(12);
    expect(estimateBilling(5).monthly).toBe(20);
    expect(estimateBilling(8).monthly).toBe(29);
    expect(estimateBilling(10).monthly).toBe(35);
    expect(estimateBilling(12).monthly).toBe(39);
    expect(estimateBilling(15).monthly).toBe(45);
    expect(estimateBilling(20).monthly).toBe(55);
    expect(estimateBilling(25).monthly).toBe(60);
  });

  it('breaks the bill down by slot so 15 clients read 5×4 + 5×3 + 5×2', () => {
    const lines = estimateBillingBreakdown(15).map((line) => [line.clients, line.price, line.subtotal]);
    expect(lines).toEqual([
      [5, 4, 20],
      [5, 3, 15],
      [5, 2, 10],
    ]);
    expect(estimateBillingBreakdown(0)).toEqual([]);
    expect(estimateBillingBreakdown(25).map((line) => line.clients)).toEqual([5, 5, 10, 5]);
  });

  it('marks only the slot where the last client falls', () => {
    expect(activeBillingTier(15)?.price).toBe(2);
    expect(activeBillingTier(5)?.price).toBe(4);
    expect(activeBillingTier(6)?.price).toBe(3);
    expect(activeBillingTier(60)?.price).toBe(1);
    expect(activeBillingTier(0)).toBeNull();
  });

  it('turns three skinfolds into a body-fat percentage', () => {
    const fat = jacksonPollock3({ age: 30, sex: 'male', sites: { abdomen: 20, chest: 12, thigh: 18 } });
    expect(fat).toBeGreaterThan(10);
    expect(fat).toBeLessThan(25);
  });
});
