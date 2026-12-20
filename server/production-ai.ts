import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { blobStore, RevisionConflict } from './blob-store.ts';
export { RevisionConflict, entityTag } from './blob-store.ts';
import { baseUrl, validateSettings } from './ai-input.ts';
import type { AiSettings } from '../src/cms/types.ts';

export type Env = Record<string, string | undefined>;
type Settings = Pick<AiSettings, 'baseUrl' | 'model' | 'rules' | 'knowledge'> & { apiKey: string };
const path = 'portfolio/ai-settings.v1';

export function productionAi(env: Env, store = blobStore(env.BLOB_READ_WRITE_TOKEN || '', path)) {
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
