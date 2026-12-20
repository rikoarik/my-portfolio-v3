import { useEffect, useState } from 'react';
import { ArrowLeft, SignOut } from '@phosphor-icons/react';
import AiPanel from './AiPanel';
import { Button, Field, TextInput } from './fields';
import type { AiSettings } from './types';

async function request(method: string, data?: unknown) {
  const response = await fetch('/api/admin', {
    method, headers: { 'Content-Type': 'application/json', 'X-CMS-Request': '1' },
    cache: 'no-store', body: JSON.stringify(data),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error || 'Halaman admin belum bisa dibuka. Coba refresh dulu.', { cause: response.status });
  }
  return (result.settings || null) as AiSettings | null;
}

export default function ProductionAdmin() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [busy, setBusy] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    request('GET').then(value => { if (active) setSettings(value); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function submit(method: 'POST' | 'DELETE' | 'PUT', body?: unknown) {
    if (busy || (method === 'DELETE' && dirty && !confirm('Perubahanmu belum disimpan. Tetap keluar?'))) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      setSettings(await request(method, body));
      setDirty(false);
      setSaved(method === 'PUT');
    } catch (err) {
      if (err instanceof Error && err.cause === 401) {
        setSettings(null);
        setDirty(false);
      }
      setError(err instanceof Error ? err.message : 'Gagal terhubung ke server.');
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <main lang="id" className="grid min-h-dvh place-items-center bg-[#24352b] px-5 py-12 text-[#242920]">
    <div className="w-full max-w-[400px]">
      <a href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-[#f4f3eb]"><ArrowLeft /> Kembali ke portofolio</a>
      <form className="space-y-6 bg-[#f4f3eb] p-7 sm:p-9" onSubmit={event => {
        event.preventDefault();
        const password = new FormData(event.currentTarget).get('password');
        event.currentTarget.reset();
        void submit('POST', { password });
      }}>
        <div>
          <p className="text-3xl font-extrabold tracking-[-.085em]">arik.</p>
          <h1 className="mt-7 text-2xl font-semibold tracking-tight">Admin AI Chat</h1>
          <p className="mt-1 text-sm text-[#555b4d]">Masuk untuk atur model AI dan cara chat menjawab.</p>
        </div>
        <Field label="Kata sandi"><TextInput type="password" name="password" autoComplete="current-password" required maxLength={256} /></Field>
        {error && <p role="alert" className="text-sm text-[#8c4a3f]">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy} className="w-full">{busy ? 'Memeriksa…' : 'Masuk'}</Button>
      </form>
    </div>
  </main>;

  return <main lang="id" className="min-h-dvh bg-[#f4f3eb] text-[#242920]">
    <header className="bg-[#24352b] text-[#f4f3eb]">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3 sm:px-8">
        <a href="/" className="text-2xl font-extrabold tracking-[-.085em]">arik<span className="text-[#dce9a3]">.</span></a>
        <span className="text-xs uppercase tracking-[.14em] text-[#dce9a3]">Produksi</span>
        <button type="button" disabled={busy} className="ml-auto flex items-center gap-2 py-2 text-sm" onClick={() => void submit('DELETE')}><SignOut /> Keluar</button>
      </div>
    </header>
    <form onSubmit={event => { event.preventDefault(); void submit('PUT', settings); }}>
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-8">
        <AiPanel production value={settings} saving={busy} onChange={value => {
          setSettings(value); setDirty(true); setSaved(false); setError('');
        }} />
      </div>
      <footer className="sticky bottom-0 border-t border-[#ced0c2] bg-[#f4f3eb]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <p role={error ? 'alert' : 'status'} className={'text-sm ' + (error ? 'text-[#8c4a3f]' : 'text-[#555b4d]')}>
            {error || (saved ? 'Sudah tersimpan. Chat berikutnya pakai pengaturan baru.' : dirty ? 'Belum disimpan' : 'Pengaturan aktif')}
          </p>
          <Button className="shrink-0" variant="primary" type="submit" disabled={busy || !dirty}>{busy ? 'Memproses…' : 'Simpan'}</Button>
        </div>
      </footer>
    </form>
  </main>;
}
