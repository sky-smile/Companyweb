/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    // 将 /admin/ 之外的路径重定向到 /admin/ 对应路径
    // 例如 /login → /admin/login，/content/news → /admin/content/news
    {
      name: 'redirect-to-base',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split('?')[0] ?? '';
          if (url && !url.startsWith('/admin/') && url !== '/admin' && !url.startsWith('/@') && !url.startsWith('/src/') && !url.startsWith('/api/') && url !== '/api' && !url.startsWith('/uploads/') && url !== '/favicon.ico') {
            const target = `/admin${url}`;
            res.writeHead(302, { Location: target });
            res.end();
            return;
          }
          next();
        });
      },
    },
  ],
  base: '/admin/',
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
  },
});
