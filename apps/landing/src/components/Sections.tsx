import { Phone } from './Mockups';

const features = [
  [
    'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 11a3 3 0 1 0 0-6M21 20c0-2.5-1.5-4.6-3.6-5.5',
    'Clientes',
    'Ficha, objetivos, salud y adherencia de cada uno.',
  ],
  ['M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12', 'Rutinas y cardio', 'Plantillas de pesas, cardio y días extra reutilizables.'],
  ['M4 5h6v14H4zM14 5h6v14h-6z', 'Biblioteca', 'Ejercicios con vídeo, imagen e indicaciones propias.'],
  [
    'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 3v4M16 3v4',
    'Calendario',
    'Sesiones planificadas de todos tus clientes.',
  ],
  ['M4 5h16v11H8l-4 4z', 'Chat e incidencias', 'Mensajes, adjuntos y avisos de molestias o dudas.'],
  ['M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6', 'Reporte y nutrición', 'Informe semanal en PDF y planes de alimentación.'],
] as const;

const clientPoints = [
  ['Sesión del día guiada', 'Series, pesos y descansos, con vídeo de cada ejercicio.'],
  ['Check-in diario y reporte semanal', 'Sueño, energía y ánimo, sin perseguir a nadie por WhatsApp.'],
  ['Progreso y tests físicos', 'Ven cómo mejoran semana a semana.'],
  ['Health Connect', 'Pasos, sueño y pulso del reloj, sin teclear nada.'],
];

export function CoachSection() {
  return (
    <section className="sec" id="entrenadores">
      <div className="wrap">
        <p className="eyebrow">Para entrenadores</p>
        <h2>Todo tu negocio de entrenamiento en un solo panel</h2>
        <p className="lead">
          Planifica, asigna y revisa desde el ordenador. Tus clientes lo reciben al momento en su móvil.
        </p>
        <div className="feats">
          {features.map(([icon, title, text]) => (
            <div className="card feat" key={title}>
              <div className="ic">
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="18"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <path d={icon} />
                </svg>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ClientSection() {
  return (
    <section className="sec alt" id="clientes">
      <div className="wrap split">
        <div className="phones">
          <Phone
            action="Enviar check-in"
            caption="Buenos días, Ana"
            rows={[
              { name: 'Sueño', value: '7 h 30' },
              { name: 'Energía', value: '4 / 5' },
              { name: 'Ánimo', value: '5 / 5' },
            ]}
            title="¿Cómo has dormido?"
            width={140}
          />
          <Phone
            action="Ver detalle"
            caption="Progreso"
            rows={[
              { name: 'Mejor marca', value: '85 kg', done: true },
              { name: 'Volumen', value: '+12%' },
              { name: 'Sesiones', value: '4 de 5' },
            ]}
            title="Sentadilla"
            width={140}
          />
        </div>
        <div>
          <p className="eyebrow">Para tus clientes</p>
          <h2>Tus clientes entrenan con tu plan en el bolsillo</h2>
          <ul className="points">
            {clientPoints.map(([title, text]) => (
              <li key={title}>
                <span className="check">&#10003;</span>
                <span>
                  <b>{title}</b>
                  {text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
