import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { promisify } from 'node:util';
import { BlobPreconditionFailedError } from '@vercel/blob';
import { productionAi, RevisionConflict, type Env } from '../server/production-ai.ts';
import { SettingsError } from '../server/ai-input.ts';

const derive = promisify(scrypt);
const cookieName = '__Host-portfolio-admin';
const ttl = 4 * 3600;

async function parseBody(req: IncomingMessage & { body?: unknown }, limit: number) {
  let raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  if (req.body === undefined) {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      if ((size += chunk.length) > limit) return;
      chunks.push(Buffer.from(chunk));
    }
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.byteLength(raw) <= limit) return JSON.parse(raw);
}

export function createAdminHandler(env: Env, open = productionAi) {
  const attempts = new Map<string, { count: number; until: number }>();
  const sign = (token: string) => createHmac('sha256', Buffer.from(env.CMS_CONFIG_KEY!, 'base64url'))
    .update('portfolio-session-v1:' + env.CMS_PASSWORD_HASH + ':' + token).digest('base64url');

  function authorized(req: IncomingMessage) {
    const cookie = req.headers.cookie?.split(/;\s*/).find(part => part.startsWith(cookieName + '='));
    const token = cookie?.slice(cookieName.length + 1);
    if (!token || !/^\d{13}\.[\w-]{22}\.[\w-]{43}$/.test(token)) return false;
    const [expires, nonce, signature] = token.split('.');
    return Number(expires) > Date.now() && timingSafeEqual(Buffer.from(signature), Buffer.from(sign(expires + '.' + nonce)));
  }

  return async (req: IncomingMessage, res: ServerResponse) => {
    const send = (status: number, body: object) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
      res.end(JSON.stringify(body));
    };
    const session = (token: string) => res.setHeader('Set-Cookie',
      cookieName + '=' + token + '; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (token ? ttl : 0));
    const method = req.method || '';
    if (req.headers['x-cms-request'] !== '1' || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
      || (method !== 'GET' && req.headers.origin !== 'https://' + req.headers.host)) return send(403, { error: 'Akses ditolak.' });
    if (method === 'DELETE') {
      session('');
      return send(200, { authenticated: false });
    }
    if (!/^[\w-]{22}\.[\w-]{43}$/.test(env.CMS_PASSWORD_HASH || '') ||
        !/^[\w-]{43}$/.test(env.CMS_CONFIG_KEY || '') || !env.BLOB_READ_WRITE_TOKEN) {
      return send(503, { error: 'Admin produksi belum dikonfigurasi.' });
    }
    try {
      if (method === 'POST' || method === 'PUT') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415, { error: 'Gunakan JSON.' });
      }
      if (method === 'POST') {
        const ip = req.headers['x-vercel-forwarded-for']?.toString() || req.socket.remoteAddress || 'unknown';
        const now = Date.now();
        for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
        const entry = attempts.get(ip) ?? { count: 0, until: now + 300000 };
        if (++entry.count > 6 || attempts.size >= 2000) return send(429, { error: 'Terlalu banyak percobaan. Coba lagi dalam 5 menit.' });
        attempts.set(ip, entry);
        const { password } = await parseBody(req, 1024).catch(() => null) || {};
        const [salt, expected] = env.CMS_PASSWORD_HASH!.split('.');
        if (typeof password !== 'string' || !password || password.length > 256 ||
            !timingSafeEqual(await derive(password, Buffer.from(salt, 'base64url'), 32) as Buffer, Buffer.from(expected, 'base64url'))) {
          return send(401, { error: 'Kata sandi salah.' });
        }
        attempts.delete(ip);
        const token = (Date.now() + ttl * 1000) + '.' + randomBytes(16).toString('base64url');
        session(token + '.' + sign(token));
        return send(200, { authenticated: true, settings: await open(env).read() });
      }
      if (!authorized(req)) {
        return method === 'GET' ? send(200, { authenticated: false }) : send(401, { error: 'Sesi berakhir. Silakan masuk lagi.' });
      }
      if (method === 'GET') return send(200, { authenticated: true, settings: await open(env).read() });
      if (method !== 'PUT') return send(405, { error: 'Metode tidak tersedia.' });
      const data = await parseBody(req, 300000).catch(() => null);
      if (!data?.revision) return send(400, { error: 'Pengaturan tidak valid.' });
      return send(200, { authenticated: true, settings: await open(env).save(data) });
    } catch (error) {
      if (error instanceof SettingsError) return send(400, { error: error.message });
      if (error instanceof RevisionConflict || error instanceof BlobPreconditionFailedError) {
        return send(409, { error: 'Ada perubahan di sesi lain. Muat ulang sebelum menyimpan.' });
      }
      return send(503, { error: 'Penyimpanan tidak tersedia. Coba lagi sebentar.' });
    }
  };
}

export default createAdminHandler(process.env);
