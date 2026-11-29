import { config } from '../config';
import { Logo } from './Nav';

const faqs = [
  [
    '¿Qué cuenta como cliente activo?',
    'Se cobra el máximo de clientes activos que tengas en el mes. Los archivados no cuentan.',
  ],
  ['¿Mis clientes pagan algo?', 'No. La app es gratuita para ellos; solo paga el entrenador.'],
  ['¿Hay app para iPhone?', 'De momento no hay app en la App Store: se usa desde el navegador del iPhone.'],
  [
    '¿Es seguro instalar el APK?',
    'Es la misma app que usan los entrenadores; Android pide permiso porque no viene de Google Play.',
  ],
  [
    '¿Dónde se guardan los datos?',
    'Las fotos y adjuntos de tus clientes son privados y solo se sirven con enlaces firmados que caducan.',
  ],
];

export function Faq() {
  return (
    <section className="sec alt" id="preguntas">
      <div className="wrap">
        <p className="eyebrow">Preguntas frecuentes</p>
        <h2>Lo que suelen preguntarnos</h2>
        <div className="faq">
          {faqs.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="final">
        <div>
          <h2>Empieza hoy con tus clientes</h2>
          <p>Crea tu primera rutina y envíasela a tu cliente.</p>
        </div>
        <a className="btn btn-white" href={config.coachWebUrl}>
          Entrar como entrenador
        </a>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="wrap foot">
      <Logo size={22} />
      <nav aria-label="Pie">
        <a href={`${config.coachWebUrl}/privacidad`}>Privacidad</a>
        <a href={`mailto:${config.contactEmail}`}>Contacto</a>
        <span>© 2026</span>
      </nav>
    </footer>
  );
}
