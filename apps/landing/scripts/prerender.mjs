import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const landingDir = resolve(import.meta.dirname, '..');
const distDir = resolve(landingDir, 'dist');
const distHtmlPath = resolve(distDir, 'index.html');
const ssrOutDir = resolve(landingDir, 'dist-ssr');

await build({
  root: landingDir,
  logLevel: 'silent',
  build: {
    ssr: resolve(landingDir, 'src/entry-server.tsx'),
    outDir: ssrOutDir,
    emptyOutDir: true,
  },
});

try {
  const jsEntry = resolve(ssrOutDir, 'entry-server.js');
  const mjsEntry = resolve(ssrOutDir, 'entry-server.mjs');
  const entryPath = existsSync(mjsEntry) ? mjsEntry : jsEntry;
  const { render } = await import(pathToFileURL(entryPath).href);
  const appHtml = render();

  const template = readFileSync(distHtmlPath, 'utf8');
  const marker = '<div id="root"></div>';
  if (!template.includes(marker)) {
    throw new Error('Could not find <div id="root"></div> in dist/index.html');
  }
  const outputHtml = template.replace(marker, () => `<div id="root">${appHtml}</div>`);

  for (const expected of ['<main', '<h1', 'Precios', 'Preguntas frecuentes']) {
    if (!outputHtml.includes(expected)) {
      throw new Error(`Prerender assertion failed: missing "${expected}" in dist/index.html`);
    }
  }

  writeFileSync(distHtmlPath, outputHtml, 'utf8');

  const legalPath = resolve(distDir, 'aviso-legal.html');
  if (existsSync(legalPath)) {
    let legalHtml = readFileSync(legalPath, 'utf8');
    if (process.env.VITE_CONTACT_EMAIL) {
      legalHtml = legalHtml.replaceAll('jose_manuel_gonzalez_benito@hotmail.com', process.env.VITE_CONTACT_EMAIL);
    }
    if (process.env.VITE_COACH_WEB_URL) {
      legalHtml = legalHtml.replaceAll('https://trainerpro-prod.web.app', process.env.VITE_COACH_WEB_URL);
    }
    writeFileSync(legalPath, legalHtml, 'utf8');
  }
} finally {
  rmSync(ssrOutDir, { recursive: true, force: true });
}
