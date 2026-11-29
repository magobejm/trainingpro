import { config } from '../config';
import { CoachPanel, Phone } from './Mockups';

const facts = [
  ['Web + app', 'Panel para ti y app para tus clientes'],
  ['Desde 1 €', 'por cliente activo al mes'],
  ['PDF semanal', 'Reporte listo para enviar'],
];

export function Hero() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div>
            <p className="eyebrow">Para entrenadores personales</p>
            <h1>Entrena con datos, no con intuición.</h1>
            <p className="sub">
              Rutinas, nutrición y seguimiento conectados para que cada cliente avance y tú gestiones a todos desde un solo
              sitio.
            </p>
            <div className="ctas">
              <a className="btn btn-white" href={config.coachWebUrl}>
                Soy entrenador &rarr;
              </a>
              <a className="btn btn-ghost" href="#descarga">
                Soy cliente
              </a>
            </div>
            <p className="trust">Sin permanencia · Pagas solo por clientes activos</p>
          </div>
          <div className="visual">
            <CoachPanel />
            <div className="visual-phone">
              <Phone
                action="Completar serie"
                caption="Hoy · Pierna A"
                rows={[
                  { name: 'Serie 1', value: '8 × 80 kg', done: true },
                  { name: 'Serie 2', value: '8 × 80 kg', done: true },
                  { name: 'Serie 3', value: '8 × 82,5 kg' },
                ]}
                title="Sentadilla"
              />
            </div>
          </div>
        </div>
      </section>
      <div className="wrap facts">
        {facts.map(([big, small]) => (
          <div className="card fact" key={big}>
            <b>{big}</b>
            <span>{small}</span>
          </div>
        ))}
      </div>
    </>
  );
}
