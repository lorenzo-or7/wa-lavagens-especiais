import { defineConfig } from 'vite';

// base relativa: o build funciona em qualquer subdiretório de hospedagem estática
export default defineConfig({
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
