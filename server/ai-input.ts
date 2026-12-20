import type { AiSettings } from '../src/cms/types.ts';

export class SettingsError extends Error {}

export function baseUrl(value: string, production = false) {
  let url: URL;
  try { url = new URL(value); } catch { throw new SettingsError('Enter a valid base URL.'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (production && (url.protocol !== 'https:' || local || !url.hostname.includes('.') || /(?:\.local|\.internal|\.localhost|\.\d+|\.)$/.test(url.hostname))) {
    throw new SettingsError('Gunakan URL HTTPS dengan nama domain publik penyedia.');
  }
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new SettingsError('Use HTTPS or a local HTTP server.');
  }
  if (url.username || url.password || url.href.includes("?") || url.href.includes("#") || /\/chat\/completions\/*$/.test(url.pathname)) {
    throw new SettingsError('Use a base URL without credentials, query parameters, fragments or /chat/completions.');
  }
  return url.href.replace(/\/+$/, '');
}

export function validateSettings(value: unknown, view: AiSettings, production = false) {
  const data = value as AiSettings;
  if (!data || data.revision !== view.revision) throw new SettingsError('AI settings changed. Reload before editing again.');
  if (typeof data.baseUrl !== 'string' || !data.baseUrl.trim() || data.baseUrl.length > 2048) throw new SettingsError('Enter the provider base URL.');
  const url = baseUrl(data.baseUrl.trim(), production);
  if (typeof data.model !== 'string' || data.model.length > 256 || /[\r\n]/.test(data.model)) throw new SettingsError('Invalid model name.');
  if (data.apiKey !== undefined && (typeof data.apiKey !== 'string' || data.apiKey.length > 4096 || /[^!-~]/.test(data.apiKey.trim()))) {
    throw new SettingsError('Invalid API key.');
  }
  if (typeof data.rules !== 'string' || !data.rules.trim() || data.rules.length > 16000) throw new SettingsError('Rules must contain 1–16,000 characters.');
  if (typeof data.knowledge !== 'string' || !data.knowledge.trim() || data.knowledge.length > 48000) throw new SettingsError('Knowledge must contain 1–48,000 characters.');
  const apiKey = data.apiKey?.trim();
  const remove = data.removeKey === true;
  if (remove && apiKey) throw new SettingsError('Choose either replacement or removal of the key.');
  if (url !== view.baseUrl && view.hasKey && !apiKey && !remove) {
    throw new SettingsError('Enter a new key or remove the current key before switching providers.');
  }
  return { data, apiKey, remove, url };
}
