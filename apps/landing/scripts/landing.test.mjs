import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { after, before, describe, it } from 'node:test';
import sharp from 'sharp';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const landingDir = resolve(import.meta.dirname, '..');
const repoRoot = resolve(landingDir, '../..');

describe('landing smoke suite', () => {
  let viteServer;

  before(async () => {
    viteServer = await createServer({
      root: landingDir,
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
  });

  after(async () => {
    await viteServer?.close();
  });

  it('computes shared BILLING_TIERS and estimateBilling consistently', async () => {
    const { BILLING_TIERS, estimateBilling } = await viteServer.ssrLoadModule('@trainerpro/billing');
    assert.equal(BILLING_TIERS.length, 4);
    assert.deepEqual(estimateBilling(0), { count: 0, monthly: 0 });
    assert.deepEqual(estimateBilling(5), { count: 5, monthly: 20 });
    assert.deepEqual(estimateBilling(10), { count: 10, monthly: 35 });
    assert.deepEqual(estimateBilling(15), { count: 15, monthly: 45 });
    assert.deepEqual(estimateBilling(20), { count: 20, monthly: 55 });
    assert.deepEqual(estimateBilling(25), { count: 25, monthly: 60 });
  });

  it('detectPlatform distinguishes Android, iPhone, iPadOS, and desktop', async () => {
    const { detectPlatform } = await viteServer.ssrLoadModule('/src/components/Download.tsx');
    assert.equal(
      detectPlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux armv8l', maxTouchPoints: 5 }),
      'android',
    );
    assert.equal(
      detectPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)', platform: 'iPhone', maxTouchPoints: 5 }),
      'ios',
    );
    assert.equal(
      detectPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', platform: 'MacIntel', maxTouchPoints: 5 }),
      'ios',
    );
    assert.equal(
      detectPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', platform: 'Win32', maxTouchPoints: 0 }),
      'other',
    );
  });

  it('renders full SSR markup with pricing tiers, FAQs, legal link, QR svg, and lazy tour images', async () => {
    const { render } = await viteServer.ssrLoadModule('/src/entry-server.tsx');
    const { faqs } = await viteServer.ssrLoadModule('/src/data/faqs.ts');
    const html = render();

    assert.match(html, /<h1\b/);
    assert.match(html, /<main\b/);
    for (const price of ['4 €', '3 €', '2 €', '1 €']) {
      assert.ok(html.includes(price), `Missing tier price "${price}"`);
    }
    for (const item of faqs) {
      assert.ok(html.includes(item.question), `Missing FAQ question "${item.question}"`);
      assert.ok(html.includes(item.answer), `Missing FAQ answer "${item.answer}"`);
    }
    assert.ok(html.includes('href="/aviso-legal"'));
    assert.ok(html.includes('href="/menu-navidad/"'));
    assert.ok(html.includes('menú navidad'));
    assert.match(html, /class="qr"[^>]*>[\s\S]*<svg\b/);
    assert.match(html, /<img[^>]*loading="lazy"/);
    assert.match(html, /<img[^>]*decoding="async"/);
  });

  it('has a valid 1200x630 OG image', async () => {
    const ogPath = resolve(landingDir, 'public/og-image.png');
    assert.ok(existsSync(ogPath), 'public/og-image.png must exist');
    const meta = await sharp(ogPath).metadata();
    assert.equal(meta.width, 1200);
    assert.equal(meta.height, 630);
  });

  it('has complete OG/Twitter meta tags and JSON-LD matching src/data/faqs.ts in index.html', async () => {
    const { faqs } = await viteServer.ssrLoadModule('/src/data/faqs.ts');
    const indexHtml = readFileSync(resolve(landingDir, 'index.html'), 'utf8');

    assert.ok(indexHtml.includes('es_ES'));
    assert.ok(indexHtml.includes('og-image.png'));
    assert.ok(indexHtml.includes('summary_large_image'));

    const ldMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, 'JSON-LD script block must exist in index.html');
    const jsonLd = JSON.parse(ldMatch[1]);
    const types = jsonLd['@graph'].map((node) => node['@type']);
    assert.ok(types.includes('Organization'));
    assert.ok(types.includes('SoftwareApplication'));
    assert.ok(types.includes('FAQPage'));

    const faqPage = jsonLd['@graph'].find((node) => node['@type'] === 'FAQPage');
    assert.deepEqual(
      faqPage.mainEntity.map((q) => ({ question: q.name, answer: q.acceptedAnswer.text })),
      faqs.map(({ question, answer }) => ({ question, answer })),
    );
  });

  it('updates sitemap.xml with lastmod and /aviso-legal', () => {
    const sitemap = readFileSync(resolve(landingDir, 'public/sitemap.xml'), 'utf8');
    assert.ok(sitemap.includes('<lastmod>'));
    assert.ok(sitemap.includes('https://trainerpro-landing.web.app/aviso-legal'));
  });

  it('provides a CSP-clean Christmas menu page', () => {
    const menuPath = resolve(landingDir, 'public/menu-navidad/index.html');
    assert.ok(existsSync(menuPath), 'public/menu-navidad/index.html must exist');
    const html = readFileSync(menuPath, 'utf8');
    assert.match(html, /<h1\b/);
    assert.ok(html.includes('href="/"'), 'Christmas menu must link back to /');
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i, 'Christmas menu must not contain inline scripts');
    assert.ok(existsSync(resolve(landingDir, 'public/menu-navidad/menu-navidad.js')));
    assert.ok(existsSync(resolve(landingDir, 'public/menu-navidad/navidad.png')));
  });

  it('provides CSP-clean static aviso-legal.html and 404.html pages', () => {
    for (const file of ['public/aviso-legal.html', 'public/404.html']) {
      const fullPath = resolve(landingDir, file);
      assert.ok(existsSync(fullPath), `${file} must exist`);
      const html = readFileSync(fullPath, 'utf8');
      assert.match(html, /<h1\b/);
      assert.ok(html.includes('href="/"'), `${file} must link back to /`);
      assert.doesNotMatch(html, /<script\b/i, `${file} must not contain inline scripts`);
    }

    const legalHtml = readFileSync(resolve(landingDir, 'public/aviso-legal.html'), 'utf8');
    assert.match(legalHtml, /<h1[^>]*>\s*Aviso legal\s*<\/h1>/);
    assert.match(legalHtml, /[Tt]itular/);
    assert.match(legalHtml, /[Rr]esponsable/);
    assert.match(legalHtml, /mailto:/);
    assert.match(legalHtml, /condiciones de uso/i);
    assert.match(legalHtml, /[Ff]echa de actualizaci[oó]n/);
    assert.doesNotMatch(legalHtml, /Entrena con datos, no con intuición/);
  });

  it('serves the Christmas menu HTML at /menu-navidad without the home page', async () => {
    const menuServer = await createServer({
      root: landingDir,
      configFile: resolve(landingDir, 'vite.config.ts'),
      server: { host: '127.0.0.1', port: 0 },
      logLevel: 'silent',
    });
    await menuServer.listen();
    try {
      const address = menuServer.httpServer?.address();
      assert.ok(address && typeof address === 'object', 'Vite server must expose a TCP address');
      const response = await fetch(`http://127.0.0.1:${address.port}/menu-navidad`);
      const html = await response.text();
      assert.equal(response.status, 200);
      assert.match(html, /<h1\b[^>]*>[\s\S]*Navidad/);
      assert.equal(html.includes('Entrena con datos, no con intuición.'), false);
      assert.ok(html.includes('href="/"'), '/menu-navidad must link back to the landing');
    } finally {
      await menuServer.close();
    }
  });

  it('serves the legal notice HTML at /aviso-legal without the home page', async () => {
    const legalServer = await createServer({
      root: landingDir,
      configFile: resolve(landingDir, 'vite.config.ts'),
      server: { host: '127.0.0.1', port: 0 },
      logLevel: 'silent',
    });
    await legalServer.listen();
    try {
      const address = legalServer.httpServer?.address();
      assert.ok(address && typeof address === 'object', 'Vite server must expose a TCP address');
      const response = await fetch(`http://127.0.0.1:${address.port}/aviso-legal`);
      const html = await response.text();
      assert.equal(response.status, 200);
      assert.match(html, /<h1[^>]*>\s*Aviso legal\s*<\/h1>/);
      assert.equal(html.includes('Entrena con datos, no con intuición.'), false);
      assert.ok(html.includes('href="/"'), '/aviso-legal must link back to the landing');
      assert.match(html, /condiciones de uso/i);
    } finally {
      await legalServer.close();
    }
  });

  it('configures /tour/** Cache-Control on landing target without altering web target in firebase.json', () => {
    const firebase = JSON.parse(readFileSync(resolve(repoRoot, 'firebase.json'), 'utf8'));
    const landing = firebase.hosting.find((h) => h.target === 'landing');
    const web = firebase.hosting.find((h) => h.target === 'web');
    assert.ok(landing, 'landing target must exist');
    assert.ok(web, 'web target must exist');

    const tourRule = landing.headers.find((h) => h.source === '/tour/**');
    assert.ok(tourRule, 'landing target must have /tour/** cache header rule');
    const cacheHeader = tourRule.headers.find((h) => h.key === 'Cache-Control');
    assert.ok(cacheHeader?.value.includes('max-age=2592000'));

    assert.equal(
      web.headers.some((h) => h.source === '/tour/**'),
      false,
    );
  });

  it('gives each tour step its own image, a mobile crop, a caption, and an enlarge control', async () => {
    const { webSteps, appSteps } = await viteServer.ssrLoadModule('/src/tour/steps.ts');
    const images = [...webSteps, ...appSteps].map((step) => step.image);
    assert.equal(new Set(images).size, images.length, 'each tour step must have its own image');

    for (const step of webSteps) {
      const mobilePath = resolve(landingDir, `public/tour/${step.image}-m.webp`);
      assert.ok(existsSync(mobilePath), `${step.image}-m.webp must exist for mobile`);
      const meta = await sharp(mobilePath).metadata();
      assert.ok((meta.width ?? 0) > 0 && (meta.width ?? 0) <= 900, `${step.image}-m.webp must be a mobile crop`);
    }

    const { render } = await viteServer.ssrLoadModule('/src/entry-server.tsx');
    const html = render();
    assert.match(html, /Ampliar captura/);
    assert.match(html, /tour-caption/);
    assert.match(html, /web-1-clientes-m\.webp/);

    const css = readFileSync(resolve(landingDir, 'src/styles.css'), 'utf8');
    const mobileIdx = css.indexOf('@media (max-width: 900px)');
    assert.ok(mobileIdx > -1, 'mobile media query must exist');
    const mobileCss = css.slice(mobileIdx);
    assert.match(mobileCss, /\.tour-caption\s*\{[^}]*display:\s*block/);
    assert.match(mobileCss, /\.app-phone\s*\{[^}]*width:\s*100%/);
    assert.match(mobileCss, /\.browser\s+\.shot\s*\{[^}]*width:\s*100%/);
  });

  it('closes the mobile menu after Precios, outside click, or scroll, and shows a close icon', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="root"></div><button id="outside">fuera</button></body></html>', {
      url: 'http://localhost:5174/',
      pretendToBeVisual: true,
    });
    const { window } = dom;
    const previous = {
      window: globalThis.window,
      document: globalThis.document,
      navigator: globalThis.navigator,
      HTMLElement: globalThis.HTMLElement,
      Node: globalThis.Node,
    };
    globalThis.window = window;
    globalThis.document = window.document;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: window.navigator });
    globalThis.HTMLElement = window.HTMLElement;
    globalThis.Node = window.Node;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;

    const { act, createElement } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { Nav } = await viteServer.ssrLoadModule('/src/components/Nav.tsx');
    const rootEl = window.document.getElementById('root');
    assert.ok(rootEl);
    const root = createRoot(rootEl);

    const burger = () => window.document.querySelector('button.burger');
    const menu = () => window.document.getElementById('mobile-nav-menu');

    try {
      await act(async () => {
        root.render(createElement(Nav));
      });

      await act(async () => {
        burger()?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      });
      assert.equal(burger()?.getAttribute('aria-expanded'), 'true');
      assert.equal(burger()?.getAttribute('aria-label'), 'Cerrar menú');
      assert.equal(menu()?.hasAttribute('hidden'), false);
      assert.match(burger()?.textContent ?? '', /[×✕xX]/);
      assert.doesNotMatch(burger()?.textContent ?? '', /☰/);

      const precios = [...(menu()?.querySelectorAll('a') ?? [])].find((link) => link.textContent === 'Precios');
      assert.ok(precios, 'Precios link must exist in the mobile menu');
      await act(async () => {
        precios.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      });
      assert.equal(burger()?.getAttribute('aria-expanded'), 'false');
      assert.equal(menu()?.hasAttribute('hidden'), true);

      await act(async () => {
        burger()?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      });
      await act(async () => {
        window.document.getElementById('outside')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      });
      assert.equal(burger()?.getAttribute('aria-expanded'), 'false');
      assert.equal(menu()?.hasAttribute('hidden'), true);

      await act(async () => {
        burger()?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      });
      await act(async () => {
        window.dispatchEvent(new window.Event('scroll'));
      });
      assert.equal(burger()?.getAttribute('aria-expanded'), 'false');
      assert.equal(menu()?.hasAttribute('hidden'), true);
    } finally {
      await act(async () => {
        root.unmount();
      });
      globalThis.window = previous.window;
      globalThis.document = previous.document;
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: previous.navigator });
      globalThis.HTMLElement = previous.HTMLElement;
      globalThis.Node = previous.Node;
      window.close();
    }
  });

  it('explains stored data, who can see each type, and links to the privacy policy', async () => {
    const { faqs } = await viteServer.ssrLoadModule('/src/data/faqs.ts');
    const dataFaq = faqs.find((item) => item.question === '¿Dónde se guardan los datos?');
    assert.ok(dataFaq, 'data FAQ must exist');
    const answer = dataFaq.answer.toLowerCase();
    for (const word of ['cuenta', 'entrenamiento', 'chat', 'fotos']) {
      assert.ok(answer.includes(word), `data FAQ must mention ${word}`);
    }
    assert.ok(answer.includes('entrenador'), 'data FAQ must say the coach can see client data');
    assert.ok(answer.includes('cliente'), 'data FAQ must say the client can see their data');
    assert.ok(answer.includes('administraci'), 'data FAQ must say who in administration can see data');

    const { render } = await viteServer.ssrLoadModule('/src/entry-server.tsx');
    const html = render();
    const faqStart = html.indexOf('id="preguntas"');
    assert.ok(faqStart > -1, 'FAQ section must exist');
    const faqHtml = html.slice(faqStart, html.indexOf('</section>', faqStart));
    assert.match(faqHtml, /href="[^"]*\/privacidad"/);
    assert.match(faqHtml, /[Pp]ol[ií]tica de privacidad/);
  });

  it('keeps the hero phone mockup compact and positioned on mobile viewports', () => {
    const css = readFileSync(resolve(landingDir, 'src/styles.css'), 'utf8');
    assert.match(css, /\.phone\s*\{[^}]*width:\s*var\(--phone-w,\s*150px\);/);
    const mobileIdx = css.indexOf('@media (max-width: 900px)');
    assert.ok(mobileIdx > -1, 'mobile media query must exist');
    const mobileCss = css.slice(mobileIdx);
    assert.doesNotMatch(mobileCss, /\.visual-phone\s*\{[^}]*position:\s*static/);
    assert.match(mobileCss, /\.visual-phone\s*\{[^}]*position:\s*absolute/);
    assert.match(mobileCss, /\.visual-phone\s+\.phone-screen\s*\{[^}]*min-height:\s*0/);
  });
});
