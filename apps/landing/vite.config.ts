import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  envPrefix: ['VITE_'],
  plugins: [react()],
  resolve: {
    alias: {
      // Solo la fórmula de precios: evita arrastrar todo @trainerpro/shared a la landing.
      '@trainerpro/billing': resolve(__dirname, '../../packages/shared/src/billing/pricing-tier.ts'),
    },
  },
});
