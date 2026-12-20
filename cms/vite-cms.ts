import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { SettingsError, type aiSettings } from './ai-settings.ts';
import type { Plugin } from 'vite';

const run = promisify(execFile);
const SECTIONS = ['projects', 'profile', 'services', 'site'] as const;
type Section = (typeof SECTIONS)[number];

const COOKIE = 'cms_session';
const SESSION_MS = 8 * 60 * 60 * 1000;
const BODY_LIMIT = 12 * 1024 * 1024;
const UPLOAD_NAME = /^[a-z0-9][a-z0-9-]*$/;
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const SAFE_URL = /^(?:\/|https?:\/\/|mailto:|tel:)/i;

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(new HttpError(413, 'Payload too large.'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const raw = await readBody(request);
  try {
    const parsed = JSON.parse(raw || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    return parsed as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'Body must be a JSON object.');
  }
}

function cookies(request: IncomingMessage) {
  const header = request.headers.cookie ?? '';
  return new Map(header.split(';').map(part => {
    const index = part.indexOf('=');
    return index === -1 ? [part.trim(), ''] : [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1))];
  }));
}

function digest(value: string) {
  return createHash('sha256').update(value).digest();
}

function sameSecret(a: string, b: string) {
  return timingSafeEqual(digest(a), digest(b));
}

function validateSection(section: Section, value: any) {
  const fail = (message: string): never => { throw new HttpError(422, message); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('Section content must be an object.');

  if (section === 'projects') {
    if (!Array.isArray(value.projects)) fail('projects.projects must be an array.');
    value.projects.forEach((project: any, index: number) => {
      const where = 'projects[' + index + ']';
      if (!project || typeof project !== 'object') fail(where + ' must be an object.');
      if (typeof project.slug !== 'string' || !SLUG.test(project.slug)) fail(where + '.slug must be a lowercase slug.');
      if (typeof project.title !== 'string' || !project.title.trim()) fail(where + '.title is required.');
      if (!['professional', 'products', 'experiments'].includes(project.category)) fail(where + '.category is invalid.');
      if (!Array.isArray(project.gallery)) fail(where + '.gallery must be an array.');
      if (!Array.isArray(project.evidenceLinks)) fail(where + '.evidenceLinks must be an array.');
      if (!Array.isArray(project.sourceIds)) fail(where + '.sourceIds must be an array.');
      if (!Array.isArray(project.relatedSlugs)) fail(where + '.relatedSlugs must be an array.');
    });
    if (new Set(value.projects.map((project: any) => project.slug)).size !== value.projects.length) fail('Project slugs must be unique.');
  }

  if (section === 'profile') {
    if (!value.profile || typeof value.profile.name !== 'string' || !value.profile.name.trim()) fail('profile.name is required.');
    if (!value.education || typeof value.education !== 'object') fail('education is required.');
    if (value.education.thesis !== undefined && typeof value.education.thesis !== 'string') fail('education.thesis must be text.');
    if (typeof value.background !== 'string') fail('background must be text.');
    if (!Array.isArray(value.experience)) fail('experience must be an array.');
    if (!Array.isArray(value.expertise)) fail('expertise must be an array.');
  }

  if (section === 'services') {
    if (!Array.isArray(value.services)) fail('services.services must be an array.');
    value.services.forEach((service: any, index: number) => {
      const where = 'services[' + index + ']';
      if (!service || typeof service.slug !== 'string' || !SLUG.test(service.slug)) fail(where + '.slug must be a lowercase slug.');
      if (typeof service.title !== 'string' || !service.title.trim()) fail(where + '.title is required.');
      if (!Array.isArray(service.includes)) fail(where + '.includes must be an array.');
      if (!Array.isArray(service.proof)) fail(where + '.proof must be an array.');
    });
    if (!Array.isArray(value.processSteps)) fail('processSteps must be an array.');
  }

  if (section === 'site') {
    if (!Array.isArray(value.pages)) fail('site.pages must be an array.');
    value.pages.forEach((page: any, index: number) => {
      if (!page || typeof page.path !== 'string' || !page.path.startsWith('/')) fail('site.pages[' + index + '].path must start with /');
      if (typeof page.title !== 'string' || !page.title.trim()) fail('site.pages[' + index + '].title is required.');
      if (typeof page.description !== 'string') fail('site.pages[' + index + '].description must be text.');
    });
  }

  walkStrings(value, (key, text) => {
    if ((key === 'src' || key === 'href') && !SAFE_URL.test(text.trim())) {
      fail('Unsafe URL in ' + key + ': ' + text.slice(0, 60));
    }
  });
}

function walkStrings(value: unknown, visit: (key: string, text: string) => void, key = '') {
  if (typeof value === 'string') { visit(key, value); return; }
  if (Array.isArray(value)) { value.forEach(item => walkStrings(item, visit, key)); return; }
  if (value && typeof value === 'object') {
    for (const [childKey, child] of Object.entries(value)) walkStrings(child, visit, childKey);
  }
}

function assertSafeFilename(name: string) {
  if (!UPLOAD_NAME.test(name)) throw new HttpError(422, 'Invalid image name.');
  return name.slice(0, 60);
}

function decodeImage(dataUrl: unknown) {
  if (typeof dataUrl !== 'string') throw new HttpError(422, 'Image payload is missing.');
  const match = /^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new HttpError(422, 'Image must be a base64 webp, png, or jpeg.');
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) throw new HttpError(413, 'Image is larger than 4 MB.');
  return buffer;
}

export function cmsPlugin(options: { password: string; root: string; ai: ReturnType<typeof aiSettings> }): Plugin {
  const root = resolve(options.root);
  const contentDir = join(root, 'content');
  const imageDir = join(root, 'public', 'images', 'cms');
  const signingKey = createHmac('sha256', options.password || 'unconfigured').update('portfolio-cms-session-v1').digest();
  const attempts = new Map<string, { count: number; reset: number }>();

  function createToken() {
    const expires = Date.now() + SESSION_MS;
    return expires + '.' + createHmac('sha256', signingKey).update(String(expires)).digest('base64url');
  }

  function isAuthenticated(request: IncomingMessage) {
    const token = cookies(request).get(COOKIE);
    if (!token) return false;
    const [expires, signature] = token.split('.');
    if (!expires || !signature) return false;
    const expected = createHmac('sha256', signingKey).update(expires).digest('base64url');
    if (signature.length !== expected.length) return false;
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
    return Number(expires) > Date.now();
  }

  function throttleKey(request: IncomingMessage) {
    return request.socket.remoteAddress ?? 'local';
  }

  function loginThrottled(request: IncomingMessage) {
    const key = throttleKey(request);
    const entry = attempts.get(key);
    if (!entry || entry.reset < Date.now()) return false;
    return entry.count >= 8;
  }

  function noteFailure(request: IncomingMessage) {
    const key = throttleKey(request);
    const now = Date.now();
    const entry = attempts.get(key);
    if (!entry || entry.reset < now) attempts.set(key, { count: 1, reset: now + 10 * 60 * 1000 });
    else entry.count += 1;
  }

  function requireSameOrigin(request: IncomingMessage) {
    if (request.headers['x-cms-request'] !== '1') throw new HttpError(403, 'Missing CMS request header.');
    const origin = request.headers.origin;
    if (origin && request.headers.host) {
      const expected = 'http://' + request.headers.host;
      if (origin !== expected) throw new HttpError(403, 'Origin is not allowed.');
    }
  }

  async function readSection(section: Section) {
    const file = join(contentDir, section + '.json');
    return JSON.parse(await readFile(file, 'utf8'));
  }

  async function writeSection(section: Section, value: unknown) {
    const file = join(contentDir, section + '.json');
    const temporary = file + '.' + randomBytes(4).toString('hex') + '.tmp';
    await writeFile(temporary, JSON.stringify(value, null, 2) + '\n', 'utf8');
    await rename(temporary, file);
  }

  return {
    name: 'portfolio-cms',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/cms')) return next();

        try {
          const method = request.method ?? 'GET';
          const path = url.pathname.replace(/\/+$/, '') || '/api/cms';

          if (path === '/api/cms/session' && method === 'GET') {
            send(response, 200, {
              configured: Boolean(options.password),
              authenticated: Boolean(options.password) && isAuthenticated(request),
            });
            return;
          }

          if (path === '/api/cms/login' && method === 'POST') {
            if (!options.password) throw new HttpError(503, 'CMS_PASSWORD is not set. Add it to .env.local and restart the dev server.');
            if (loginThrottled(request)) throw new HttpError(429, 'Too many attempts. Wait a few minutes.');
            const body = await readJson(request);
            if (typeof body.password !== 'string' || !sameSecret(body.password, options.password)) {
              noteFailure(request);
              throw new HttpError(401, 'Password is incorrect.');
            }
            attempts.delete(throttleKey(request));
            response.setHeader('Set-Cookie', COOKIE + '=' + encodeURIComponent(createToken()) + '; Path=/api/cms; HttpOnly; SameSite=Strict; Max-Age=' + Math.floor(SESSION_MS / 1000));
            send(response, 200, { ok: true });
            return;
          }

          if (path === '/api/cms/logout' && method === 'POST') {
            requireSameOrigin(request);
            response.setHeader('Set-Cookie', COOKIE + '=; Path=/api/cms; HttpOnly; SameSite=Strict; Max-Age=0');
            send(response, 200, { ok: true });
            return;
          }

          if (!options.password) throw new HttpError(503, 'CMS_PASSWORD is not set. Add it to .env.local and restart the dev server.');
          if (!isAuthenticated(request)) throw new HttpError(401, 'Not signed in.');

          if (path === '/api/cms/content' && method === 'GET') {
            const sections = Object.fromEntries(await Promise.all(SECTIONS.map(async section => [section, await readSection(section)])));
            send(response, 200, { sections: { ...sections, ai: await options.ai.read() } });
            return;
          }

          if (path === '/api/cms/content/ai' && method === 'PUT') {
            requireSameOrigin(request);
            const body = await readJson(request);
            const ai = await options.ai.save(body.value);
            send(response, 200, { ok: true, savedAt: new Date().toISOString(), ai });
            return;
          }

          const saveMatch = /^\/api\/cms\/content\/([a-z]+)$/.exec(path);
          if (saveMatch && method === 'PUT') {
            requireSameOrigin(request);
            const section = saveMatch[1] as Section;
            if (!SECTIONS.includes(section)) throw new HttpError(404, 'Unknown content section.');
            const body = await readJson(request);
            validateSection(section, body.value);
            await writeSection(section, body.value);
            send(response, 200, { ok: true, savedAt: new Date().toISOString() });
            return;
          }

          if (path === '/api/cms/upload' && method === 'POST') {
            requireSameOrigin(request);
            const body = await readJson(request);
            const name = assertSafeFilename(String(body.name ?? ''));
            const stamp = Date.now().toString(36);
            const base = name + '-' + stamp;
            const full = decodeImage(body.full);
            const small = body.small ? decodeImage(body.small) : undefined;
            await mkdir(imageDir, { recursive: true });
            await writeFile(join(imageDir, base + '.webp'), full);
            let smallPath: string | undefined;
            if (small) {
              await writeFile(join(imageDir, base + '-480.webp'), small);
              smallPath = '/images/cms/' + base + '-480.webp';
            }
            send(response, 200, {
              src: '/images/cms/' + base + '.webp',
              small: smallPath,
              provenance: 'Uploaded from the CMS',
            });
            return;
          }

          if (path === '/api/cms/publish' && method === 'POST') {
            requireSameOrigin(request);
            try {
              const { stdout, stderr } = await run('npm', ['run', 'build'], { cwd: root, timeout: 5 * 60 * 1000, maxBuffer: 16 * 1024 * 1024 });
              send(response, 200, { ok: true, output: (stdout + stderr).trim().split('\n').slice(-40).join('\n') });
            } catch (error: any) {
              send(response, 500, {
                ok: false,
                error: 'Build failed.',
                output: String(error?.stdout ?? '') + String(error?.stderr ?? '') || String(error?.message ?? error),
              });
            }
            return;
          }

          throw new HttpError(404, 'Unknown CMS endpoint.');
        } catch (error) {
          if (error instanceof SettingsError) send(response, 422, { error: error.message });
          else if (error instanceof HttpError) send(response, error.status, { error: error.message });
          else {
            console.error('[cms]', error);
            send(response, 500, { error: 'Unexpected CMS error.' });
          }
        }
      });
    },
  };
}
