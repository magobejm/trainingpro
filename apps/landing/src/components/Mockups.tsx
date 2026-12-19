import type { CSSProperties } from 'react';
import { brand } from '../config';

export type SetRow = { name: string; value: string; done?: boolean };

export const demoClients = [
  { initials: 'AL', name: 'Ana López', goal: 'Ganancia muscular', pct: 94, color: brand.primary },
  { initials: 'CR', name: 'Carlos Ruiz', goal: 'Pérdida de grasa', pct: 78, color: brand.success },
  { initials: 'MG', name: 'Marta Gil', goal: 'Movilidad', pct: 61, color: brand.warning },
  { initials: 'JS', name: 'Javier Soto', goal: 'Rendimiento', pct: 88, color: brand.violet },
];

export function CoachPanel() {
  return (
    <div className="panel" role="img" aria-label="Panel del entrenador con la lista de clientes y su adherencia">
      <div className="panel-h">
        Clientes <span className="chip">24 activos</span>
      </div>
      {demoClients.map((c) => (
        <div className="row" key={c.initials}>
          <span className="av" style={{ background: c.color }}>
            {c.initials}
          </span>
          <span>
            {c.name}
            <br />
            <small>{c.goal}</small>
          </span>
          <span className="bar">
            <b style={{ width: `${c.pct}%` }} />
          </span>
        </div>
      ))}
    </div>
  );
}

type PhoneProps = { caption: string; title: string; rows: SetRow[]; action: string; width?: number };

export function Phone({ caption, title, rows, action, width = 150 }: PhoneProps) {
  return (
    <div
      className="phone"
      style={{ '--phone-w': `${width}px` } as CSSProperties}
      role="img"
      aria-label={`App del cliente: ${title}`}
    >
      <div className="phone-screen">
        <small>{caption}</small>
        <strong>{title}</strong>
        {rows.map((r) => (
          <div className={r.done ? 'set done' : 'set'} key={r.name}>
            <span>{r.name}</span>
            <span>{r.value}</span>
          </div>
        ))}
        <div className="mini">{action}</div>
      </div>
    </div>
  );
}
