import { createAdminHandler } from './api/admin.ts';
import { createChatHandler } from './api/chat.ts';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { aiSettings } from './cms/ai-settings.ts';
import { cmsPlugin } from './cms/vite-cms.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  const ai = aiSettings(root, env);
  const chat = createChatHandler({}, ai.runtime);
  return {
    define: {
      __DEPLOYMENT_HOSTS__: JSON.stringify([
        process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL,
      ].filter(Boolean)),
    },
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/content/chat/**'] } },
    resolve: {
      alias: { '@': resolve(root, 'src') },
    },
    build: {
      manifest: true,
      sourcemap: false,
      minify: true,
    },
    plugins: [
      react(),
      {
        name: 'portfolio-chat',
        configureServer(server) { server.middlewares.use('/api/chat', chat); },
        configurePreviewServer(server) {
          server.middlewares.use('/api/chat', chat);
          server.middlewares.use('/api/admin', createAdminHandler({}));
        },
      },
      tailwind(),
      cmsPlugin({ password: env.CMS_PASSWORD ?? '', root, ai }),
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
