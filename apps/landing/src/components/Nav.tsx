import { useState } from 'react';
import { config } from '../config';

const links = [
  ['#entrenadores', 'Entrenadores'],
  ['#clientes', 'Clientes'],
  ['#recorrido', 'Recorrido'],
  ['#precios', 'Precios'],
  ['#preguntas', 'Preguntas'],
];

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <a className="logo" href="#top">
      <img alt="" height={size} src="/logo.png" width={size} />
      TrainerPro
    </a>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Logo />
        <nav aria-label="Principal" className="links">
          {links.map(([href, label]) => (
            <a href={href} key={href}>
              {label}
            </a>
          ))}
        </nav>
        <a className="btn btn-primary" href={config.coachWebUrl}>
          Entrar
        </a>
        <button aria-expanded={open} aria-label="Abrir menú" className="burger" onClick={() => setOpen(!open)} type="button">
          &#9776;
        </button>
      </div>
      <nav aria-label="Menú móvil" className={open ? 'menu open' : 'menu'} onClick={() => setOpen(false)}>
        {links.map(([href, label]) => (
          <a href={href} key={href}>
            {label}
          </a>
        ))}
        <a href={config.coachWebUrl}>Entrar</a>
      </nav>
    </header>
  );
}
