import {
  activeBillingTier,
  BILLING_TIERS,
  estimateBilling,
  estimateBillingBreakdown,
  type BillingTier,
} from '@trainerpro/billing';
import { useState } from 'react';

function formatTierRange(tier: BillingTier): string {
  return Number.isFinite(tier.upTo) ? `clientes ${tier.from} a ${tier.upTo}` : `a partir del ${tier.from}`;
}

const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });

export function Pricing() {
  const [count, setCount] = useState(15);
  const { monthly } = estimateBilling(count);
  const lines = estimateBillingBreakdown(count);
  const active = activeBillingTier(count);
  const sum = lines.map((line) => `${line.clients} × ${eur.format(line.price)}`).join(' + ');
  return (
    <section className="sec" id="precios">
      <div className="wrap">
        <p className="eyebrow">Precios</p>
        <h2>Pagas solo por los clientes activos del mes</h2>
        <p className="lead">
          El precio es escalonado: los 5 primeros clientes a 4 €, los 5 siguientes a 3 €, del 11 al 20 a 2 € y desde el 21 a
          1 €. Cada cliente se cobra al precio de su tramo, sin permanencia ni cuota fija.
        </p>
        <div className="tiers">
          {BILLING_TIERS.map((tier) => (
            <div
              aria-current={active?.from === tier.from ? 'true' : undefined}
              className={active?.from === tier.from ? 'tier on' : 'tier'}
              key={tier.from}
            >
              <b>{`${tier.price} €`}</b>
              <span>{formatTierRange(tier)}</span>
            </div>
          ))}
        </div>
        <div className="card calc">
          <label htmlFor="clients-range">
            Clientes activos: {count}
            <input
              id="clients-range"
              max={60}
              min={1}
              onChange={(e) => setCount(Math.round(Number(e.target.value)))}
              type="range"
              value={count}
            />
          </label>
          <div aria-live="polite" className="total">
            <b>{eur.format(monthly)}</b>
            <span>al mes</span>
          </div>
          <p className="calc-sum">
            {`${sum} = ${eur.format(monthly)}`}
            <small>{`Media: ${eur2.format(monthly / count)} por cliente`}</small>
          </p>
        </div>
      </div>
    </section>
  );
}
