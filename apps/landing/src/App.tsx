import { useEffect } from 'react';
import { Download } from './components/Download';
import { Faq, Footer, FinalCta } from './components/Footer';
import { Hero } from './components/Hero';
import { Nav } from './components/Nav';
import { Pricing } from './components/Pricing';
import { ClientSection, CoachSection } from './components/Sections';
import { Tour } from './tour/Tour';

function useReveal() {
  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>('.sec');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.08 },
    );
    items.forEach((el) => {
      el.classList.add('reveal');
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);
}

export function App() {
  useReveal();
  return (
    <div id="top">
      <Nav />
      <main id="contenido-principal">
        <Hero />
        <CoachSection />
        <ClientSection />
        <section className="sec" id="recorrido">
          <div className="wrap">
            <p className="eyebrow">Recorrido virtual</p>
            <h2>Mira cómo funciona por dentro</h2>
            <p className="lead">
              Un paseo por lo que usas tú en el ordenador y lo que ven tus clientes en el móvil. Los datos son de ejemplo.
            </p>
            <Tour />
          </div>
        </section>
        <Download />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
