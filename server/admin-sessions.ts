import { createHash } from 'node:crypto';
import { BlobPreconditionFailedError } from '@vercel/blob';
import { blobStore } from './blob-store.ts';
import type { Env } from './production-ai.ts';

type Session = { id: string; expires: number };
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export function adminSessions(env: Env, store = blobStore(env.BLOB_READ_WRITE_TOKEN || '', 'portfolio/admin-sessions.v1')) {
  async function read() {
    const record = await store.load();
    const sessions: Session[] = record ? JSON.parse(record.text) : [];
    return { active: sessions.filter(session => session.expires > Date.now()), etag: record?.etag };
  }

  async function update(token: string, expires?: number) {
    const id = digest(token);
    for (let attempt = 0; ; attempt++) {
      const { active, etag } = await read();
      const next = active.filter(session => session.id !== id);
      if (expires) next.push({ id, expires });
      else if (active.length === next.length) return;
      try {
        await store.write(JSON.stringify(next.slice(-32)), etag);
        return;
      } catch (error) {
        if (!(error instanceof BlobPreconditionFailedError) || attempt >= 2) throw error;
      }
    }
  }

  return {
    async has(token: string) {
      const id = digest(token);
      return (await read()).active.some(session => session.id === id);
    },
    issue: (token: string, expires: number) => update(token, expires),
    revoke: (token: string) => update(token),
  };
}
