import { get } from '@vercel/blob';
import type { IncomingMessage, ServerResponse } from 'node:http';

export default async function image(req: IncomingMessage, res: ServerResponse) {
  const id = new URL(req.url || '/', 'https://localhost').searchParams.get('id');
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  if (!id || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(-480)?\.webp$/.test(id)) return res.writeHead(404).end();
  const blob = await get('portfolio/images/' + id, { access: 'private' });
  if (!blob || blob.statusCode !== 200) return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  res.end(Buffer.from(await new Response(blob.stream).arrayBuffer()));
}
