import { useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react';
import { config } from '../config';
import { webSteps, appSteps, type TourStep } from './steps';

type Tab = 'web' | 'app';

const INTERVAL_MS = 4500;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useTourVisibility(tourRef: RefObject<HTMLDivElement | null>) {
  const [inView, setInView] = useState(false);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const el = tourRef.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      setHasEnteredView(true);
      return undefined;
    }
    const viewObserver = new IntersectionObserver((entries) => setInView(entries.some((entry) => entry.isIntersecting)), {
      threshold: 0.1,
    });
    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '250px 0px' },
    );
    viewObserver.observe(el);
    preloadObserver.observe(el);
    return () => {
      viewObserver.disconnect();
      preloadObserver.disconnect();
    };
  }, [tourRef]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    setPageVisible(document.visibilityState === 'visible');
    const onVisibilityChange = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return { inView, hasEnteredView, pageVisible };
}

function TourShot({
  step,
  mobileCrop,
  width,
  height,
}: {
  step: TourStep;
  mobileCrop: boolean;
  width: number;
  height: number;
}) {
  const [enlarged, setEnlarged] = useState(false);

  useEffect(() => {
    if (!enlarged) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnlarged(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enlarged]);

  return (
    <>
      <button
        aria-label={`Ampliar captura: ${step.title}`}
        className="shot-enlarge"
        onClick={() => setEnlarged(true)}
        type="button"
      >
        <picture>
          {mobileCrop ? <source media="(max-width: 900px)" srcSet={`/tour/${step.image}-m.webp`} /> : null}
          <img
            alt={step.alt}
            className="shot"
            decoding="async"
            height={height}
            loading="lazy"
            src={`/tour/${step.image}.webp`}
            width={width}
          />
        </picture>
        <span className="shot-enlarge-label">Ampliar captura</span>
      </button>
      {enlarged ? (
        <div
          aria-label={step.alt}
          aria-modal="true"
          className="shot-lightbox"
          onClick={() => setEnlarged(false)}
          role="dialog"
        >
          <img alt={step.alt} src={`/tour/${step.image}.webp`} />
          <button className="btn btn-white" onClick={() => setEnlarged(false)} type="button">
            Cerrar captura
          </button>
        </div>
      ) : null}
    </>
  );
}

function BrowserFrame({ step }: { step: TourStep }) {
  return (
    <div className="browser">
      <div className="browser-bar">
        {['#F87171', '#FBBF24', '#34D399'].map((c) => (
          <span className="dot" key={c} style={{ background: c }} />
        ))}
        <span className="url">{`${config.coachWebUrl.replace('https://', '')}/${step.route}`}</span>
      </div>
      <TourShot height={900} mobileCrop step={step} width={1440} />
    </div>
  );
}

function PhoneFrame({ step }: { step: TourStep }) {
  return (
    <div className="app-phone">
      <TourShot height={844} mobileCrop={false} step={step} width={390} />
    </div>
  );
}

export function Tour() {
  const [tab, setTab] = useState<Tab>('web');
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const tourRef = useRef<HTMLDivElement>(null);
  const { inView, hasEnteredView, pageVisible } = useTourVisibility(tourRef);

  const steps = tab === 'web' ? webSteps : appSteps;
  const current = steps[index] ?? steps[0];
  const effectivePlaying = playing && !hovered && !focused && inView && pageVisible;

  useEffect(() => {
    if (prefersReducedMotion()) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!effectivePlaying) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % steps.length), INTERVAL_MS);
    return () => clearInterval(id);
  }, [effectivePlaying, steps.length]);

  useEffect(() => {
    if (!hasEnteredView) return;
    steps.forEach((s) => {
      new Image().src = `/tour/${s.image}.webp`;
    });
  }, [hasEnteredView, steps]);

  if (!current) return null;

  const choose = (i: number) => {
    setIndex((i + steps.length) % steps.length);
    setPlaying(false);
  };
  const pick = (t: Tab) => {
    setTab(t);
    setIndex(0);
  };
  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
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
      <div
        className="tour"
        onBlur={handleBlur}
        onFocus={() => setFocused(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        ref={tourRef}
      >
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
        <div aria-live={effectivePlaying ? 'off' : 'polite'} style={{ minWidth: 0 }}>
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
