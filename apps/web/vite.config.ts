import { defineConfig, loadEnv } from 'vite';

// Ports come from the root .env: WEB_PORT for this app, API_PORT for the /api proxy (P07). The language too:
// APP_LANG (or VITE_APP_LANG) of the root .env or the Vercel settings, English when unset, same as the API.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../..', '');
  const api = `http://localhost:${env.API_PORT || 8787}`;
  const lang = env.VITE_APP_LANG || env.APP_LANG || 'en';
  return {
    define: { 'import.meta.env.VITE_APP_LANG': JSON.stringify(lang) },
    server: { port: Number(env.WEB_PORT || 5173), proxy: { '/api': api } },
    preview: { port: Number(env.WEB_PORT || 5173), proxy: { '/api': api } },
    // Astryx marks its modules 'use client' for React Server Components; a client bundle can ignore it.
    build: { rollupOptions: { onwarn: (w, warn) => w.code !== 'MODULE_LEVEL_DIRECTIVE' && warn(w) } },
  };
});
