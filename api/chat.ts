import { providerAgent } from '../server/ai-transport.ts';
import { baseUrl } from '../server/ai-input.ts';
import { fetch as requestProvider } from 'undici';
import { productionAi } from '../server/production-ai.ts';
import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { fileContent, productionContent } from '../server/production-content.ts';

type Turn = { role: 'user' | 'assistant'; content: string };
type Language = 'id' | 'en';
type Config = Record<string, string | undefined>;
type Request = IncomingMessage & { body?: unknown };
const maxBytes = 24000;
const read = (path: string) => readFile(resolve(process.cwd(), 'content', path), 'utf8');

async function knowledge(settings: Config, env: Config) {
  const [rules, notes, content, translations] = await Promise.all([
    settings.rules ?? read('chat/rules.md'), settings.knowledge ?? read('chat/knowledge.md'),
    env.VERCEL && env.BLOB_READ_WRITE_TOKEN ? productionContent(env).read().then(result => result.sections) : fileContent(),
    read('id.json'),
  ]);
  const list = content.projects.projects;
  const work = list.map(({ title, slug, status, summary, context, role, technicalApproach }) =>
    ({ title, path: '/work/' + slug, status, summary, context, role, technicalApproach }));
  const offerings = content.services.services.map(({ title, includes }: {title: string; includes: string[]}) => ({ title, includes }));
  const bio = content.profile;
  const answers = new Map<string, string>();
  for (const block of notes.split(/^### /m).slice(1)) {
    const key = block.split('\n', 1)[0].trim();
    for (const [, lang, text] of block.matchAll(/^- (id|en) — (.+)$/gm)) answers.set(key + '.' + lang, text.trim());
  }
  return {
    prompt: [rules, notes, JSON.stringify({ ...bio, work, offerings })].join('\n\n'),
    email: bio.profile.email as string, answers, work, id: JSON.parse(translations) as Record<string, string>,
  };
}

const topics = [
  ['education', /kuliah|pendidikan|univ|education|degree|skripsi|thesis|study/],
  ['photography', /hobi|hobb|minat|foto|photogra|interest/],
  ['services', /jasa|layanan|service|freelanc/],
  ['skills', /skill|stack|teknologi|tech|flutter|kotlin|android|keahlian|bahasa pemrograman|bikin aplikasi.*pakai apa/],
  ['projects', /proyek|project|portfolio|portofolio|produk|dexotic|karya|product|been building/],
  ['profile', /^(hi|halo|hello|hai)\b|siapa (itu )?arik|who is arik|about arik|tentang arik|pengalaman|experience|kerja di|where does arik work/],
] as const;

function localAnswer(question: string, language: Language, data: Awaited<ReturnType<typeof knowledge>>) {
  const q = question.toLowerCase();
  const id = /\b(apa|siapa|bagaimana|gimana|tentang|proyek|peran|kerja|kapan|dimana|berapa|keahlian|pendidikan|kontak|hobi)\b/.test(q)
    || (language === 'id' && !/\b(what|who|when|where|how|which|tell|does)\b/.test(q));
  const project = data.work.find(p => q.includes(p.title.toLowerCase()) || q.includes(p.path.slice(6)));
  if (/kontak|hubungi|email|contact|hire|tarif|harga|\brate\b|available|tersedia|biaya/.test(q))
    return (id ? 'Soal proyek, jadwal, atau biaya, kamu bisa langsung email Arik di ' : 'You can ask Arik about a project, his schedule, or his rates at ') + data.email + '.';
  const topic = project?.path.slice(6) ?? topics.find(([, pattern]) => pattern.test(q))?.[0];
  const answer = topic && data.answers.get(topic + (id ? '.id' : '.en'));
  if (answer) return answer;
  if (project) {
    const fact = project.role || project.summary;
    const text = id ? data.id[fact] || fact : fact;
    const quote = id ? 'Kata Arik,' : 'Here’s how Arik puts it.';
    return quote + ' “' + text + '” ' + project.path;
  }
  return id ? 'Aku belum tahu soal itu. Kamu bisa tanya langsung ke Arik lewat /contact'
    : 'I’m not sure about that. You can ask Arik directly at /contact';
}

async function parseInput(req: Request) {
  let body = req.body;
  if (body === undefined) {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) return;
      chunks.push(Buffer.from(chunk));
    }
    body = Buffer.concat(chunks).toString('utf8');
  }
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  if (Buffer.byteLength(raw) > maxBytes) return;
  const { language, messages } = JSON.parse(raw);
  if (!['id', 'en'].includes(language) || !Array.isArray(messages) || !messages.length || messages.length > 7 || messages.length % 2 !== 1) return;
  const turns: Turn[] = [];
  for (const [index, item] of messages.entries()) {
    const role = index % 2 ? 'assistant' : 'user';
    if (item?.role !== role || typeof item.content !== 'string' || !item.content.trim() || item.content.length > (index % 2 ? 1600 : 600)) return;
    turns.push({ role, content: item.content.trim() });
  }
  return { language: language as Language, turns };
}

async function complete(env: Config, prompt: string, turns: Turn[], production: boolean) {
  const endpoint = baseUrl(env.OPENAI_BASE_URL || 'https://api.openai.com/v1', production);
  const url = new URL(endpoint + '/chat/completions');
  const response = await requestProvider(url, {
    dispatcher: production ? providerAgent : undefined,
    method: 'POST', signal: AbortSignal.timeout(35000), redirect: 'error',
    headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      ...(url.hostname === 'kenari.id' && env.OPENAI_MODEL?.startsWith('muse-ember-')
        ? { max_tokens: 2048, reasoning_effort: 'minimal' }
        : url.hostname === 'api.openai.com' ? { max_completion_tokens: 1536 } : { max_tokens: 1024 }),
      messages: [{ role: 'system', content: prompt }, ...turns] }),
  });
  if (!response.ok) {
    console.warn('AI provider HTTP status', response.status);
    return;
  }
  const data = await response.json() as { choices?: { finish_reason?: string; message?: { content?: unknown } }[] };
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  const answer = Array.isArray(content)
    ? content.filter(part => part?.type === 'text' && typeof part.text === 'string').map(part => part.text).join('')
    : content;
  if (typeof answer === 'string' && answer.trim()) return answer.trim().slice(0, 1600);
  console.warn('AI provider returned no answer', choice?.finish_reason === 'length' ? 'length' : 'empty');
}

export function createChatHandler(env: Config, provider?: () => Promise<Config>) {
  const requests = new Map<string, { until: number; count: number }>();
  return async (req: Request, res: ServerResponse) => {
    const send = (status: number, payload: object) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(payload));
    };
    if (req.method !== 'POST') return send(405, { error: 'method' });
    if (req.headers['sec-fetch-site'] === 'cross-site') return send(403, { error: 'origin' });
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415, { error: 'json' });
    if (Number(req.headers['content-length']) > maxBytes) return send(413, { error: 'size' });
    const ip = (env.VERCEL && req.headers['x-vercel-forwarded-for']?.toString()) || req.socket.remoteAddress || 'local';
    const now = Date.now();
    for (const [key, item] of requests) if (item.until <= now) requests.delete(key);
    const bucket = requests.get(ip) ?? { until: now + 60000, count: 0 };
    if (++bucket.count > 12 || requests.size >= 5000) return send(429, { error: 'limit' });
    requests.set(ip, bucket);
    const input = await parseInput(req).catch(() => undefined);
    if (!input) return send(400, { error: 'invalid' });
    const settings = provider ? await provider().catch(() => undefined) : env;
    if (!settings || (env.VERCEL && (!settings.OPENAI_API_KEY || !settings.OPENAI_MODEL))) {
      return send(503, { error: 'ai_unavailable' });
    }
    const data = await knowledge(settings, env).catch(() => undefined);
    if (!data) return send(503, { error: 'unavailable' });
    const { language, turns } = input;
    if (settings?.OPENAI_API_KEY && settings.OPENAI_MODEL) {
      const answer = await complete(settings, data.prompt + '\nSite language: ' + language, turns, !!env.VERCEL).catch(error => {
        console.warn('AI provider request failed', error?.name === 'TimeoutError' ? 'timeout' : 'connection or response');
      });
      if (answer) return send(200, { answer, source: 'ai' });
      return send(502, { error: 'ai_unavailable' });
    }
    return send(200, { answer: localAnswer(turns.at(-1)!.content, language, data), source: 'faq' });
  };
}

export default createChatHandler(process.env, async () => {
  if (!process.env.CMS_CONFIG_KEY && !process.env.BLOB_READ_WRITE_TOKEN) return process.env;
  return productionAi(process.env).runtime();
});
