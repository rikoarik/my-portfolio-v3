import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Some providers use robots-only tokens instead of a separate HTTP user agent.
const restricted = [
  'Google-Extended', 'Applebot-Extended', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'CCBot', 'Bytespider',
  'Amazonbot', 'PerplexityBot', 'Perplexity-User', 'Meta-ExternalAgent',
  'Meta-ExternalFetcher', 'cohere-ai', 'Diffbot', 'ImagesiftBot', 'YouBot',
];

export function robotsTxt(origin) {
  if (!origin) return 'User-agent: *\nDisallow: /\n';
  return [
    'User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/admin', '',
    ...restricted.map(bot => 'User-agent: ' + bot),
    'Disallow: /', '', 'Sitemap: ' + new URL('/sitemap.xml', origin).href, '',
  ].join('\n');
}

export async function checkPublicFiles(directory) {
  for (const file of await readdir(directory, { recursive: true })) {
    if (/\.(?:map|tsx?|jsx)$/i.test(file)) {
      throw new Error('Unexpected source file in public build: ' + file);
    }
    if (/\.(?:[cm]?js|css)$/i.test(file)) {
      const code = await readFile(join(directory, file), 'utf8');
      if (/[/][/*][#@]\s*sourceMappingURL\s*=/.test(code)) {
        throw new Error('Source map reference in public build: ' + file);
      }
    }
  }
}
