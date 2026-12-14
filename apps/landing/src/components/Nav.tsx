import { useEffect, useRef, useState } from 'react';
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
  const burgerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        burgerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <header className="nav">
      <a className="skip-link" href="#contenido-principal">
        Saltar al contenido principal
      </a>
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
        <button
          aria-controls="mobile-nav-menu"
          aria-expanded={open}
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          className="burger"
          onClick={() => setOpen(!open)}
          ref={burgerRef}
          type="button"
        >
          &#9776;
        </button>
      </div>
      <nav
        aria-label="Menú móvil"
        className={open ? 'menu open' : 'menu'}
        hidden={!open}
        id="mobile-nav-menu"
        onClick={() => setOpen(false)}
      >
        {links.map(([href, label]) => (
          <a href={href} key={href}>
            {label}
          </a>
        ))}
        <a className="btn btn-primary" href={config.coachWebUrl}>
          Entrar
        </a>
      </nav>
    </header>
  );
}
