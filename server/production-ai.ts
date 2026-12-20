import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { get, put } from '@vercel/blob';
import { baseUrl, validateSettings } from './ai-input.ts';
import type { AiSettings } from '../src/cms/types.ts';

export type Env = Record<string, string | undefined>;
type Settings = Pick<AiSettings, 'baseUrl' | 'model' | 'rules' | 'knowledge'> & { apiKey: string };
const path = 'portfolio/ai-settings.v1';

// Compression can add W/ to the GET tag. Blob's conditional PUT expects
// the original quoted tag returned by PUT and HEAD.
export function entityTag(value: string) {
  const tag = value.replace(/^W\//, '');
  if (!tag) throw new Error('Missing storage version');
  return tag;
}

function blobStore(token: string) {
  return {
    async load() {
      const result = await get(path, { access: 'private', useCache: false, token });
      if (!result) return null;
      if (result.statusCode !== 200) throw new Error('Storage unavailable');
      return { text: await new Response(result.stream).text(), etag: entityTag(result.blob.etag) };
    },
    async write(text: string, etag?: string) {
      const saved = await put(path, text, {
        access: 'private', token, addRandomSuffix: false, ifMatch: etag,
        allowOverwrite: !!etag, contentType: 'application/octet-stream',
      });
      return entityTag(saved.etag);
    },
  };
}

export class RevisionConflict extends Error {}

export function productionAi(env: Env, store = blobStore(env.BLOB_READ_WRITE_TOKEN || '')) {
  const secret = Buffer.from(env.CMS_CONFIG_KEY || '', 'base64url');
  if (secret.length !== 32 || !env.BLOB_READ_WRITE_TOKEN) throw new Error('Storage not configured');
  const key = createHmac('sha256', secret).update('portfolio-settings-v1').digest();

  function encrypt(settings: Settings) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([cipher.update(JSON.stringify(settings), 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
  }

  function decrypt(text: string): Settings {
    const bytes = Buffer.from(text, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'));
  }

  function snapshot(settings: Settings, etag?: string) {
    const { baseUrl, model, apiKey, rules, knowledge } = settings;
    const revision = createHmac('sha256', key).update(etag ?? JSON.stringify(settings)).digest('hex');
    const view: AiSettings = { baseUrl, model, rules, knowledge, hasKey: !!apiKey, revision };
    return { view, etag, apiKey };
  }

  async function read() {
    const saved = await store.load();
    if (saved) return snapshot(decrypt(saved.text), saved.etag);
    return snapshot({
      baseUrl: baseUrl(env.OPENAI_BASE_URL || 'https://api.openai.com/v1', true),
      model: env.OPENAI_MODEL || '', apiKey: env.OPENAI_API_KEY || '',
      rules: await readFile('content/chat/rules.md', 'utf8'),
      knowledge: await readFile('content/chat/knowledge.md', 'utf8'),
    });
  }

  async function save(value: AiSettings) {
    const current = await read();
    if (value?.revision !== current.view.revision) throw new RevisionConflict();
    const { data, apiKey, remove, url } = validateSettings(value, current.view, true);
    const next = {
      baseUrl: url, model: data.model.trim(), rules: data.rules, knowledge: data.knowledge,
      apiKey: remove ? '' : apiKey || current.apiKey,
    };
    const etag = await store.write(encrypt(next), current.etag);
    return snapshot(next, etag).view;
  }

  async function runtime() {
    const { apiKey, view } = await read();
    return {
      OPENAI_API_KEY: apiKey, OPENAI_BASE_URL: view.baseUrl, OPENAI_MODEL: view.model,
      rules: view.rules, knowledge: view.knowledge,
    };
  }
  return { read: async () => (await read()).view, save, runtime };
}
