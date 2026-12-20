import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { productionContent } from '../server/production-content.ts';
import { htmlPage, sitemapXml } from '../server/template.ts';
// @ts-ignore Vite generates the production renderer after type checking.
import * as runtime from '../.ssr/entry-server.js';

const { render, portfolio } = runtime as typeof import('../src/entry-server.tsx');
const layout = readFile('.ssr/page.json', 'utf8').then(text => JSON.parse(text));

export default async function page(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  const path = new URL(req.url || '/', 'https://localhost').searchParams.get('route') || '/';
  const [config, changes] = await Promise.all([
    layout,
    productionContent(process.env).published().catch(() => {
      console.error('Published content unavailable. Serving bundled content.');
      return {};
    }),
  ]);
  const content = portfolio(changes);
  const xml = path === '/sitemap.xml';
  const found = xml || content.sitePaths.includes(path);
  const route = found ? path : '/404';
  const body = xml ? sitemapXml(content.sitePaths, config.origin)
    : htmlPage(config, route, render(route, config.origin, content), changes);
  res.writeHead(found ? 200 : 404, {
    'Content-Type': xml ? 'application/xml; charset=utf-8' : 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(req.method === 'GET' ? body : undefined);
}
