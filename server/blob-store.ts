import { get, put } from '@vercel/blob';

// Compression can add W/ to the GET tag. Blob's conditional PUT expects
// the original quoted tag returned by PUT and HEAD.
export function entityTag(value: string) {
  const tag = value.replace(/^W\//, '');
  if (!tag) throw new Error('Missing storage version');
  return tag;
}

export function blobStore(token: string, path: string) {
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
