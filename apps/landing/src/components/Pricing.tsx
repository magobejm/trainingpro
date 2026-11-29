import { estimateBilling } from '@trainerpro/billing';
import { useState } from 'react';

const tiers = [
  ['4 €', 'clientes 1 a 5', 1],
  ['3 €', 'clientes 6 a 10', 6],
  ['2 €', 'clientes 11 a 20', 11],
  ['1 €', 'a partir del 21', 21],
] as const;

const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });

export function Pricing() {
  const [count, setCount] = useState(15);
  const { monthly } = estimateBilling(count);
  return (
    <section className="sec" id="precios">
      <div className="wrap">
        <p className="eyebrow">Precios</p>
        <h2>Pagas solo por los clientes activos del mes</h2>
        <p className="lead">Sin permanencia ni cuota fija. Cuantos más clientes, más barato cada uno.</p>
        <div className="tiers">
          {tiers.map(([price, range, from]) => (
            <div className={count >= from ? 'tier on' : 'tier'} key={price}>
              <b>{price}</b>
              <span>{range}</span>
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
            <span>al mes · {eur2.format(monthly / count)} por cliente</span>
          </div>
        </div>
      </div>
    </section>
  );
}
