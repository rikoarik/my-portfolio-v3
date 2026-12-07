import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { cmsPlugin } from './cms/vite-cms.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  return {
    resolve: {
      alias: { '@': resolve(root, 'src') },
    },
    build: {
      manifest: true,
    },
    plugins: [
      react(),
      tailwind(),
      cmsPlugin({ password: env.CMS_PASSWORD ?? '', root }),
      {
        name: 'portfolio-preview-404',
        configurePreviewServer(server) {
          const output = resolve(server.config.root, server.config.build.outDir);
          server.middlewares.use(async (request, response, next) => {
            const path = new URL(request.url ?? '/', 'http://localhost').pathname;
            const navigation = ['GET', 'HEAD'].includes(request.method ?? '');
            if (!navigation || path.slice(path.lastIndexOf('/') + 1).includes('.')) {
              next();
              return;
            }

            const relative = path.slice(1);
            const prerendered = /^[a-z0-9/-]*$/i.test(relative)
              && await stat(resolve(output, relative.replace(/^\/+/, ''), 'index.html')).catch(() => undefined);
            if (prerendered && prerendered.isFile()) {
              next();
              return;
            }

            try {
              const page = await readFile(resolve(output, '404.html'));
              response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
              response.end(request.method === 'HEAD' ? undefined : page);
            } catch (error) {
              next(error);
            }
          });
        },
      },
    ],
  };
});
