import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import QRCode from 'qrcode';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const VIRTUAL_APK_QR_ID = 'virtual:apk-qr';
const RESOLVED_VIRTUAL_APK_QR_ID = `\0${VIRTUAL_APK_QR_ID}`;
const DEFAULT_APK_URL = 'https://github.com/magobejm/trainerpro-releases/releases/latest/download/trainerpro.apk';

function apkQrPlugin(mode: string): Plugin {
  return {
    name: 'trainerpro-apk-qr',
    resolveId(id) {
      if (id === VIRTUAL_APK_QR_ID) return RESOLVED_VIRTUAL_APK_QR_ID;
      return undefined;
    },
    async load(id) {
      if (id !== RESOLVED_VIRTUAL_APK_QR_ID) return undefined;
      const env = loadEnv(mode, process.cwd(), 'VITE_');
      const apkUrl = env.VITE_APK_URL || process.env.VITE_APK_URL || DEFAULT_APK_URL;
      const svg = await QRCode.toString(apkUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
      return `export const apkQrSvg = ${JSON.stringify(svg)};`;
    },
  };
}

function legalNoticePlugin(): Plugin {
  const rewriteLegalNotice = (req: { url?: string }) => {
    if (!req.url) return;
    const [pathname, query] = req.url.split('?');
    if (pathname === '/aviso-legal' || pathname === '/aviso-legal/') {
      req.url = `/aviso-legal.html${query ? `?${query}` : ''}`;
    }
    if (pathname === '/menu-navidad' || pathname === '/menu-navidad/') {
      req.url = `/menu-navidad/index.html${query ? `?${query}` : ''}`;
    }
  };

  return {
    name: 'trainerpro-legal-notice',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewriteLegalNotice(req);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewriteLegalNotice(req);
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  envPrefix: ['VITE_'],
  plugins: [react(), apkQrPlugin(mode), legalNoticePlugin()],
  resolve: {
    alias: {
      // Solo la fórmula de precios: evita arrastrar todo @trainerpro/shared a la landing.
      '@trainerpro/billing': resolve(__dirname, '../../packages/shared/src/billing/pricing-tier.ts'),
    },
  },
}));
