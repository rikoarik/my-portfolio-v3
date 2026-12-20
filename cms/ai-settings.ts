import { baseUrl, SettingsError, validateSettings } from '../server/ai-input.ts';
export { SettingsError };
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import type { AiSettings } from '../src/cms/types.ts';

type Connection = { baseUrl: string; model: string; apiKey?: string };

async function writeAtomic(path: string, value: string, mode: number) {
  const temp = path + '.' + randomBytes(8).toString('hex') + '.tmp';
  try {
    await writeFile(temp, value, { flag: 'wx', mode });
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

export function aiSettings(root: string, env: Record<string, string | undefined>, home = homedir()) {
  // Keep credentials outside Vite's served directory, git and deployment artifacts.
  const workspace = createHash('sha256').update(root).digest('hex').slice(0, 20);
  const file = join(home, '.config', 'arik-portfolio', workspace, 'ai.json');
  const rulesFile = join(root, 'content/chat/rules.md');
  const knowledgeFile = join(root, 'content/chat/knowledge.md');
  const revisionKey = randomBytes(32);
  let saving = false;

  async function connection() {
    const stored = await readFile(file, 'utf8').catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    const defaults = {
      baseUrl: baseUrl(env.OPENAI_BASE_URL || 'https://api.openai.com/v1'),
      model: env.OPENAI_MODEL ?? '',
    };
    const config: Connection = stored === null ? defaults : JSON.parse(stored);
    // Never forward an inherited key to another provider.
    const key = config.apiKey ?? (config.baseUrl === defaults.baseUrl ? env.OPENAI_API_KEY : undefined);
    return { config, key: key ?? '' };
  }

  async function runtime() {
    const { config, key } = await connection();
    return { OPENAI_BASE_URL: config.baseUrl, OPENAI_MODEL: config.model, OPENAI_API_KEY: key };
  }

  async function snapshot() {
    const [{ config, key }, rules, knowledge] = await Promise.all([
      connection(), readFile(rulesFile, 'utf8'), readFile(knowledgeFile, 'utf8'),
    ]);
    const revision = createHmac('sha256', revisionKey).update(JSON.stringify([config, key, rules, knowledge])).digest('hex');
    const view: AiSettings = {
      baseUrl: config.baseUrl, model: config.model, hasKey: Boolean(key),
      rules, knowledge, revision,
    };
    return { view, config };
  }

  async function save(value: unknown) {
    if (saving) throw new SettingsError('A save is already in progress. Try again.');
    saving = true;
    try {
      const { view, config } = await snapshot();
      const data = value as AiSettings;
      if (!data || data.revision !== view.revision) throw new SettingsError('AI settings changed. Reload before editing again.');
      if (typeof data.baseUrl !== 'string' || !data.baseUrl.trim() || data.baseUrl.length > 2048) throw new SettingsError('Enter the provider base URL.');
      const url = baseUrl(data.baseUrl.trim());
      if (typeof data.model !== 'string' || data.model.length > 256 || /[\r\n]/.test(data.model)) throw new SettingsError('Invalid model name.');
      if (data.apiKey !== undefined && (typeof data.apiKey !== 'string' || data.apiKey.length > 4096 || /[^!-~]/.test(data.apiKey.trim()))) {
        throw new SettingsError('Invalid API key.');
      }
      if (typeof data.rules !== 'string' || !data.rules.trim() || data.rules.length > 16000) throw new SettingsError('Rules must contain 1–16,000 characters.');
      if (typeof data.knowledge !== 'string' || !data.knowledge.trim() || data.knowledge.length > 48000) throw new SettingsError('Knowledge must contain 1–48,000 characters.');
      const apiKey = data.apiKey?.trim();
      const remove = data.removeKey === true;
      if (remove && apiKey) throw new SettingsError('Choose either replacement or removal of the key.');
      if (url !== config.baseUrl && view.hasKey && !apiKey && !remove) {
        throw new SettingsError('Enter a new key or remove the current key before switching providers.');
      }
      const next: Connection = { baseUrl: url, model: data.model.trim(), apiKey: remove ? '' : apiKey || config.apiKey };
      if (url !== config.baseUrl && !apiKey) next.apiKey = '';
      if (data.rules !== view.rules) await writeAtomic(rulesFile, data.rules, 0o644);
      if (data.knowledge !== view.knowledge) await writeAtomic(knowledgeFile, data.knowledge, 0o644);
      if (apiKey || remove || url !== config.baseUrl || next.model !== config.model) {
        await mkdir(dirname(file), { recursive: true, mode: 0o700 });
        await writeAtomic(file, JSON.stringify(next) + '\n', 0o600);
      }
      return (await snapshot()).view;
    } finally {
      saving = false;
    }
  }

  return { runtime, read: async () => (await snapshot()).view, save };
}
