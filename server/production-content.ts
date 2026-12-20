import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import type { ContentSections } from '../src/cms/types.ts';
import { blobStore, RevisionConflict } from './blob-store.ts';
import type { Env } from './production-ai.ts';

type PublicContent = Omit<ContentSections, 'ai'>;
const keys = ['projects', 'profile', 'services', 'site'] as const;
const text = z.string();
const title = text.trim().min(1);
const slug = text.regex(/^[a-z0-9][a-z0-9-]*$/);
const url = z.url({ protocol: /^https?$/ });
const src = text.regex(/^\/(?:images\/[\w./-]+|api\/image\?id=[a-f0-9-]+\.webp)$/).refine(path => !path.includes('..'));
const asset = z.strictObject({
  src, alt: text, width: z.int().positive(), height: z.int().positive(),
  isConcept: z.boolean(), provenance: text, caption: text.optional(), framing: z.literal('contain').optional(),
  small: src.optional(), medium: src.optional(), large: src.optional(),
});
const project = z.strictObject({
  slug, title, summary: text, status: text, discipline: text, context: text,
  category: z.enum(['professional', 'products', 'experiments']),
  cover: asset.optional(), gallery: asset.array(), role: text.optional(), technicalApproach: text.optional(),
  evidenceLinks: z.strictObject({ label: text, href: url }).array(),
  sourceIds: text.array(), relatedSlugs: slug.array(), color: text.regex(/^#[a-f\d]{6}$/i),
});
const service = z.strictObject({
  slug, title, summary: text, detail: text, includes: text.array(),
  proof: z.strictObject({ slug, label: text }).array(),
  media: z.strictObject({ src: src.or(z.literal('')), alt: text }),
});
const unique = (items: { slug: string }[]) => new Set(items.map(item => item.slug)).size === items.length;
const schema = z.strictObject({
  projects: z.strictObject({ projects: project.array().refine(unique, 'Slug proyek harus unik.') }),
  profile: z.strictObject({
    profile: z.strictObject({
      name: title, role: text, location: text, email: z.email(), github: url, linkedin: url, instagram: url,
      dexotic: url, portfolio: z.url({ protocol: /^https$/ }), intro: text, about: text,
    }),
    education: z.strictObject({ degree: text, school: text, gpa: text, scale: text, thesis: text.optional() }),
    background: text,
    experience: z.strictObject({
      organization: text, role: text, description: text, sourceIds: text.array(), period: text.optional(), current: z.boolean().optional(),
    }).array(),
    expertise: z.strictObject({ name: text, detail: text }).array(),
  }),
  services: z.strictObject({
    services: service.array().refine(unique, 'Slug layanan harus unik.'),
    processSteps: z.strictObject({ title, detail: text }).array(),
  }),
  site: z.strictObject({ pages: z.strictObject({ path: text, title, description: text }).array() }),
}).partial();

export class ContentError extends Error {}

export async function fileContent(): Promise<PublicContent> {
  const entries = await Promise.all(keys.map(async key => [key, JSON.parse(await readFile('content/' + key + '.json', 'utf8'))]));
  return Object.fromEntries(entries);
}

export function productionContent(env: Env, store = blobStore(env.BLOB_READ_WRITE_TOKEN || '', 'portfolio/content.v1')) {
  async function load() {
    const [base, saved] = await Promise.all([fileContent(), store.load()]);
    const overrides = saved ? schema.parse(JSON.parse(saved.text)) : {};
    const sections = { ...base, ...overrides };
    const revision = createHash('sha256').update(JSON.stringify(sections)).update(saved?.etag || '').digest('hex');
    return { base, sections, overrides, revision, etag: saved?.etag };
  }

  async function save(input: { revision?: string; changes?: unknown }) {
    const parsed = schema.safeParse(input?.changes);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new ContentError('Cek ' + (issue.path.join('.') || 'konten') + '. ' + issue.message);
    }
    if (!Object.keys(parsed.data).length) throw new ContentError('Belum ada perubahan.');
    const current = await load();
    if (input.revision !== current.revision) throw new RevisionConflict();
    const overrides = { ...current.overrides, ...parsed.data };
    if (overrides.site && !isDeepStrictEqual(overrides.site.pages.map(p => p.path), current.base.site.pages.map(p => p.path))) {
      throw new ContentError('Alamat halaman utama tidak bisa diubah.');
    }
    for (const key of keys) if (isDeepStrictEqual(overrides[key], current.base[key])) delete overrides[key];
    const encoded = JSON.stringify(overrides);
    if (Buffer.byteLength(encoded) > 1500000) throw new ContentError('Konten melebihi 1,5 MB.');
    const etag = await store.write(encoded, current.etag);
    const sections = { ...current.base, ...overrides };
    const revision = createHash('sha256').update(JSON.stringify(sections)).update(etag).digest('hex');
    return { sections, revision };
  }

  return {
    async read() { const { sections, revision } = await load(); return { sections, revision }; },
    async published() { return (await load()).overrides; },
    save,
  };
}
