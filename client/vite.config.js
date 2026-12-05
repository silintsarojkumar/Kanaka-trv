import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Dev only: /api calls are forwarded by Vite.
// Default target is a local API. To use the deployed API, put this line in client/.env.local:
//   VITE_PROXY_TARGET=https://kanaka-trv.onrender.com
// (or just edit FALLBACK_TARGET below)
const FALLBACK_TARGET = 'http://localhost:5000';

export default defineConfig(({ mode }) => {
  // Read .env files from the folder this config lives in (not from wherever the terminal happens to be)
  const here = fileURLToPath(new URL('.', import.meta.url));
  const env = loadEnv(mode, here, '');
  const target = (env.VITE_PROXY_TARGET || FALLBACK_TARGET).trim().replace(/\/+$/, '');
  console.log(`\n[vite] /api is forwarded to: ${target}\n`);

  const proxy = {
    target,
    changeOrigin: true,
    secure: true,
    configure: (p) => {
      p.on('error', (err, req) => console.log(`[vite proxy] ${req.method} ${req.url} failed: ${err.message}`));
    },
  };
  return {
    plugins: [react()],
    server: { port: 5173, proxy: { '/api': proxy, '/sitemap.xml': proxy } },
  };
});
