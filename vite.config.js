import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Backend (FastAPI) for /api and /uploads during `npm run dev`.
const apiTarget = process.env.API_PROXY_TARGET || 'http://localhost:8000';

// /admin/* is the admin panel's own page (admin.html), like nginx serves it in production.
const adminRewrite = (req, _res, next) => {
  if (/^\/admin(\/|\?|$)/.test(req.url) && !req.url.startsWith('/admin.html')) req.url = '/admin.html';
  next();
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'admin-page',
      configureServer: (server) => void server.middlewares.use(adminRewrite),
      configurePreviewServer: (server) => void server.middlewares.use(adminRewrite),
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', import.meta.url)),
        admin: fileURLToPath(new URL('admin.html', import.meta.url)),
      },
    },
  },
  server: {
    proxy: {
      '/api': apiTarget,
      '/uploads': apiTarget,
    },
  },
});
