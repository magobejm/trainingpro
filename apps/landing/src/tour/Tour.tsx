import { useEffect, useState } from 'react';
import { config } from '../config';
import { webSteps, appSteps, type TourStep } from './steps';

type Tab = 'web' | 'app';

const INTERVAL_MS = 4500;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function BrowserFrame({ step }: { step: TourStep }) {
  return (
    <div className="browser">
      <div className="browser-bar">
        {['#F87171', '#FBBF24', '#34D399'].map((c) => (
          <span className="dot" key={c} style={{ background: c }} />
        ))}
        <span className="url">{`${config.coachWebUrl.replace('https://', '')}/${step.route}`}</span>
      </div>
      <img alt={step.alt} className="shot" height={900} src={`/tour/${step.image}.webp`} width={1440} />
    </div>
  );
}

function PhoneFrame({ step }: { step: TourStep }) {
  return (
    <div className="app-phone">
      <img alt={step.alt} className="shot" height={844} src={`/tour/${step.image}.webp`} width={390} />
    </div>
  );
}
export function Tour() {
  const [tab, setTab] = useState<Tab>('web');
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const steps = tab === 'web' ? webSteps : appSteps;
  const current = steps[index] ?? steps[0];

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % steps.length), INTERVAL_MS);
    return () => clearInterval(id);
  }, [playing, steps.length]);

  useEffect(() => {
    steps.forEach((s) => {
      new Image().src = `/tour/${s.image}.webp`;
    });
  }, [steps]);

  if (!current) return null;
  const choose = (i: number) => {
    setIndex((i + steps.length) % steps.length);
    setPlaying(false);
  };
  const pick = (t: Tab) => {
    setTab(t);
    setIndex(0);
  };

  return (
    <div>
      <div className="tour-bar">
        <div aria-label="Qué quieres recorrer" className="seg" role="group">
          <button aria-pressed={tab === 'web'} onClick={() => pick('web')} type="button">
            Web del entrenador
          </button>
          <button aria-pressed={tab === 'app'} onClick={() => pick('app')} type="button">
            App del cliente
          </button>
        </div>
        <button className="play" onClick={() => setPlaying(!playing)} type="button">
          {playing ? 'Pausar recorrido' : 'Reproducir recorrido'}
        </button>
      </div>
      <div className="tour">
        <div aria-label="Pasos del recorrido" className="steps" role="group">
          {steps.map((s, i) => (
            <button
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Paso ${i + 1}: ${s.title}`}
              className={i === index ? 'step on' : 'step'}
              key={s.title}
              onClick={() => choose(i)}
              type="button"
            >
              <span className="step-n">{i + 1}</span>
              <span>
                <span className="step-t">{s.title}</span>
                {i === index && <span className="step-d">{s.text}</span>}
              </span>
            </button>
          ))}
        </div>
        <div aria-live="polite" style={{ minWidth: 0 }}>
          {tab === 'web' ? <BrowserFrame step={current} /> : <PhoneFrame step={current} />}
        </div>
        <div className="tour-caption">
          <b>{current.title}</b>
          <span>{current.text}</span>
          <div className="ctas" style={{ flexDirection: 'row', marginTop: 12 }}>
            <button className="btn btn-outline" onClick={() => choose(index - 1)} type="button">
              Anterior
            </button>
            <button className="btn btn-primary" onClick={() => choose(index + 1)} type="button">
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
