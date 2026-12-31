import { config } from '../config';
import { faqs } from '../data/faqs';
import { Logo } from './Nav';

export function Faq() {
  return (
    <section className="sec alt" id="preguntas">
      <div className="wrap">
        <p className="eyebrow">Preguntas frecuentes</p>
        <h2>Lo que suelen preguntarnos</h2>
        <div className="faq">
          {faqs.map(({ question, answer, privacyLink }, i) => (
            <details key={question} open={i === 0}>
              <summary>{question}</summary>
              <p>
                {answer}
                {privacyLink ? (
                  <>
                    {' '}
                    <a href={`${config.coachWebUrl}/privacidad`}>Política de privacidad</a>
                  </>
                ) : null}
              </p>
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
      <a href="/menu-navidad/">menú navidad</a>
      <nav aria-label="Pie">
        <a href={`${config.coachWebUrl}/privacidad`}>Privacidad</a>
        <a href="/aviso-legal">Aviso legal</a>
        <a href={`mailto:${config.contactEmail}`}>Contacto</a>
        <span>© 2026</span>
      </nav>
    </footer>
  );
}
