import { useCallback, useMemo, useState, useEffect } from 'react';
import { ArrowSquareOut, CheckCircle, CloudArrowUp, SignOut, WarningCircle, X } from '@phosphor-icons/react';
import { fetchSession, loadContent, login, logout, publish, saveSection, saveContent } from './api';
import ProductionLogin from './ProductionLogin';
import AiPanel from './AiPanel';
import { Button } from './fields';
import { ProfilePanel, ProjectsPanel, ServicesPanel, SitePanel } from './panels';
import { SECTION_LABELS, type ContentSections, type SectionKey } from './types';

type Notice = { tone: 'ok' | 'error'; text: string } | null;
type Phase = 'loading' | 'login' | 'ready';

const live = import.meta.env.PROD;
const NAV: SectionKey[] = ['projects', 'profile', 'services', 'site', 'ai'];

export default function AdminApp() {
  const [revision, setRevision] = useState('');
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<Phase>('loading');
  const [configured, setConfigured] = useState(true);
  const [password, setPassword] = useState('');
  const [sections, setSections] = useState<ContentSections | null>(null);
  const [active, setActive] = useState<SectionKey>('projects');
  const [dirty, setDirty] = useState<Set<SectionKey>>(new Set());
  const [saving, setSaving] = useState<SectionKey | 'all' | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishOutput, setPublishOutput] = useState<string | null>(null);

  const authenticate = useCallback(async (credential?: string) => {
    try {
      const session = live && credential !== undefined ? await login(credential) : await fetchSession();
      setConfigured(session.configured);
      if (!session.authenticated) { setPhase('login'); return; }
      const content = await loadContent(session);
      setRevision(content.revision || '');
      setSections(content.sections);
      setDirty(new Set());
      setPhase('ready');
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Could not reach the CMS API.' });
      setPhase('login');
    }
  }, []);

  // Fetch the session once on mount; every state update happens after an await.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void authenticate(); }, [authenticate]);

  useEffect(() => {
    if (!notice || (live && notice.tone === 'error')) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);
    try {
      await login(password);
      setPassword('');
      await authenticate();
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Sign in failed.' });
    }
  }

  useEffect(() => {
    if (!dirty.size) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function signOut() {
    if (saving || (dirty.size && !confirm('Discard unsaved changes and sign out?'))) return;
    try {
      await logout();
    } catch {
      setNotice({ tone: 'error', text: live ? 'Belum berhasil keluar. Coba lagi sebentar.' : 'Sign out failed. Please try again.' });
      return;
    }
    setSections(null);
    setDirty(new Set());
    setNotice(null);
    setPhase('login');
  }

  const update = useCallback((section: SectionKey, value: ContentSections[SectionKey]) => {
    setSections(previous => previous ? { ...previous, [section]: value } : previous);
    setDirty(previous => new Set(previous).add(section));
  }, []);

  /** Slugs are referenced by related projects and service proofs, so rename them together. */
  const renameProjectSlug = useCallback((from: string, to: string) => {
    setSections(previous => previous ? {
      ...previous,
      projects: {
        projects: previous.projects.projects.map(project => ({
          ...project,
          slug: project.slug === from ? to : project.slug,
          relatedSlugs: project.relatedSlugs.map(slug => slug === from ? to : slug),
        })),
      },
      services: {
        ...previous.services,
        services: previous.services.services.map(service => ({
          ...service,
          proof: service.proof.map(item => item.slug === from ? { ...item, slug: to } : item),
        })),
      },
    } : previous);
    setDirty(previous => new Set(previous).add('projects').add('services'));
  }, []);

  async function persist(key: SectionKey, snapshot: ContentSections) {
    const result = await saveSection(key, snapshot[key]);
    if (result.ai) {
      const ai = result.ai;
      setSections(current => current ? { ...current, ai } : current);
    }
    setDirty(previous => { const next = new Set(previous); next.delete(key); return next; });
    return result;
  }

  const dirtyContent = [...dirty].filter(key => key !== 'ai');

  async function publishContent() {
    if (!sections || saving || !dirtyContent.length) return;
    setSaving('all');
    setNotice(null);
    try {
      const changes = Object.fromEntries(dirtyContent.map(key => [key, sections[key]]));
      const saved = await saveContent(revision, changes);
      setRevision(saved.revision);
      setSections({ ...saved.sections, ai: sections.ai });
      setDirty(new Set(dirty.has('ai') ? ['ai'] : []));
      setNotice({ tone: 'ok', text: 'Konten sudah tayang. Buka situs untuk melihat hasilnya.' });
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Konten belum tersimpan.' });
    } finally {
      setSaving(null);
    }
  }

  async function save(key: SectionKey) {
    if (live && key !== 'ai') return publishContent();
    if (!sections || saving || !dirty.has(key)) return;
    setSaving(key);
    setNotice(null);
    try {
      const result = await persist(key, sections);
      setNotice({ tone: 'ok', text: live ? 'Pengaturan AI sudah tersimpan.' : SECTION_LABELS[key] + ' saved at ' + new Date(result.savedAt).toLocaleTimeString() + '.' });
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Save failed.' });
    } finally {
      setSaving(null);
    }
  }

  async function saveAll() {
    if (!sections || saving || !dirty.size) return;
    setSaving('all');
    setNotice(null);
    const failed: string[] = [];
    for (const key of [...dirty]) {
      try {
        await persist(key, sections);
      } catch (error) {
        failed.push(SECTION_LABELS[key] + (error instanceof Error ? ' — ' + error.message : ''));
      }
    }
    setSaving(null);
    setNotice(failed.length
      ? { tone: 'error', text: 'Could not save: ' + failed.join(', ') + '.' }
      : { tone: 'ok', text: 'All changed sections saved.' });
  }

  async function runPublish() {
    if (dirty.size && !window.confirm('There are unsaved changes. Publish the files currently on disk anyway?')) return;
    setPublishing(true);
    setPublishOutput(null);
    try {
      const result = await publish();
      setPublishOutput(result.output ?? 'Build finished with no output.');
    } catch (error) {
      setPublishOutput(error instanceof Error ? error.message : 'Build failed.');
    } finally {
      setPublishing(false);
    }
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void save(active);
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  const activePanel = useMemo(() => {
    if (!sections) return null;
    switch (active) {
      case 'projects': return <ProjectsPanel value={sections.projects} onChange={value => update('projects', value)} onSlugChange={renameProjectSlug} />;
      case 'profile': return <ProfilePanel value={sections.profile} onChange={value => update('profile', value)} />;
      case 'services': return <ServicesPanel value={sections.services} onChange={value => update('services', value)} />;
      case 'ai': return <AiPanel production={live} value={sections.ai} onChange={value => update('ai', value)} saving={saving === 'ai' || saving === 'all'} />;
      case 'site': return <SitePanel value={sections.site} onChange={value => update('site', value)} />;
    }
  }, [active, sections, update, renameProjectSlug, saving]);

  if (phase === 'loading') {
    return <div className="grid min-h-dvh place-items-center bg-[#f4f3eb] text-[#555b4d]"><p className="animate-pulse text-sm uppercase tracking-[.2em]">Loading content…</p></div>;
  }

  if (phase === 'login' && live) {
    return <ProductionLogin busy={busy} error={notice?.text} onLogin={async credential => {
      setBusy(true);
      setNotice(null);
      await authenticate(credential);
      setBusy(false);
    }} />;
  }

  if (phase === 'login') {
    return <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#24352b] px-4 py-12 text-[#f4f3eb]">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-[#dce9a3]/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 bottom-0 h-96 w-96 rounded-full bg-[#d6b597]/10 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <p className="text-2xl font-extrabold tracking-[-.085em]">arik<span className="text-[#dce9a3]">.</span> <span className="ml-1 align-middle text-[.62rem] font-semibold uppercase tracking-[.24em] text-[#cbd5c5]">Content manager</span></p>
        <div className="mt-6 border border-[#cbd5c5]/25 bg-[#1c2a22]/80 p-6 backdrop-blur">
          <h1 className="text-xl font-medium tracking-[-.02em]">Sign in</h1>
          <p className="mt-1 text-sm leading-relaxed text-[#cbd5c5]">This panel writes directly to the content files. It only runs on the local dev server.</p>
          {!configured
            ? <div className="mt-5 border border-[#d6b597]/40 bg-[#d6b597]/10 p-4 text-sm leading-relaxed">
              <p className="font-semibold text-[#f0d9c9]">CMS_PASSWORD is not set</p>
              <p className="mt-1 text-[#e3d5c8]">Create <code className="bg-black/20 px-1">.env.local</code> in the project root with:</p>
              <pre className="mt-2 overflow-x-auto bg-black/25 p-2 text-xs">CMS_PASSWORD=your-password</pre>
              <p className="mt-2 text-xs text-[#cdbdae]">Then restart the dev server.</p>
            </div>
            : <form onSubmit={signIn} className="mt-5 space-y-3">
              <label className="block">
                <span className="text-[.68rem] font-semibold uppercase tracking-[.16em] text-[#cbd5c5]">Password</span>
                <input
                  type="password"
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  className="mt-1.5 w-full border border-[#cbd5c5]/30 bg-[#0f1a14]/60 px-3 py-2.5 text-sm text-[#f4f3eb] outline-none transition focus:border-[#dce9a3]"
                />
              </label>
              {notice?.tone === 'error' && <p role="alert" className="flex items-start gap-1.5 text-xs text-[#e8b4a8]"><WarningCircle size={14} className="mt-0.5 shrink-0" />{notice.text}</p>}
              <button type="submit" className="w-full bg-[#dce9a3] px-4 py-2.5 text-sm font-semibold text-[#24352b] transition hover:bg-[#e9f3bf]">Continue</button>
            </form>}
        </div>
        <p className="mt-4 text-center text-xs text-[#9fae9c]">Content is stored in <code className="text-[#cbd5c5]">content/*.json</code>.</p>
      </div>
    </div>;
  }

  return <div className="cms-local min-h-dvh bg-[#f4f3eb] text-[#242920]">
    <header className="sticky top-0 z-30 border-b border-[#ced0c2] bg-[#f4f3eb]/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
        <div className="flex items-baseline gap-3">
          <a href="/" className="text-xl font-extrabold tracking-[-.085em]">arik<span className="text-[#3d533d]">.</span></a>
          <span className="text-[.62rem] font-semibold uppercase tracking-[.22em] text-[#555b4d]">{live ? 'Produksi' : 'Content manager'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {live ? <Button type="button" variant="primary" disabled={!!saving || (active === 'ai' ? !dirty.has('ai') : !dirtyContent.length)} onClick={() => void save(active)}>
            <CloudArrowUp size={16} /> {saving ? 'Menyimpan…' : active === 'ai' ? 'Simpan AI' : 'Simpan konten' + (dirtyContent.length > 1 ? ' (' + dirtyContent.length + ')' : '')}
          </Button> : <>
          <span className={'hidden lg:inline mr-1 text-xs ' + (dirty.size ? 'text-[#8a6a3f]' : 'text-[#6b7063]')}>{dirty.size ? dirty.size + ' unsaved section' + (dirty.size > 1 ? 's' : '') : 'All changes saved'}</span>
          <Button type="button" onClick={() => void saveAll()} disabled={!dirty.size || saving !== null}><CloudArrowUp size={15} /> {saving === 'all' ? 'Saving…' : 'Save all'}</Button>
          <Button type="button" variant="primary" onClick={() => void save(active)} disabled={!dirty.has(active) || saving !== null}>{saving === active ? 'Saving…' : 'Save ' + (active === 'site' ? 'page metadata' : active === 'ai' ? 'AI Chat' : SECTION_LABELS[active].toLowerCase())}</Button>
          </>}
          <a href="/" target="_blank" rel="noreferrer" className="hidden lg:inline-flex items-center gap-1.5 rounded-[2px] px-3 py-2 text-sm text-[#555b4d] transition hover:bg-[#e8eadc]"><ArrowSquareOut size={15} /> {live ? 'Lihat situs' : 'View site'}</a>
          <Button type="button" variant="quiet" onClick={() => void signOut()} aria-label="Sign out"><SignOut size={15} /></Button>
        </div>
      </div>
    </header>

    <div className="mx-auto grid min-w-0 grid-cols-1 max-w-[1440px] gap-4 px-4 py-6 md:grid-cols-[210px_minmax(0,1fr)] md:px-8">
      <aside className="min-w-0 md:sticky md:top-[4.6rem] md:self-start">
        <nav aria-label="Content sections" className="flex flex-wrap gap-1 md:flex-col">
          {NAV.map(key => <button key={key} aria-current={active === key ? "page" : undefined} type="button" onClick={() => { setActive(key); window.scrollTo({ top: 0, behavior: 'instant' }); }} className={'flex shrink-0 items-center justify-between gap-2 border px-3 py-2 text-left text-sm transition md:w-full ' + (active === key ? 'border-[#3d533d] bg-[#e8eadc] font-medium' : 'border-transparent text-[#555b4d] hover:bg-[#eceee2]')}>
            <span>{SECTION_LABELS[key]}</span>
            {dirty.has(key) && <span aria-label="Unsaved" className="size-1.5 rounded-full bg-[#b07a3c]" />}
          </button>)}
        </nav>
        {live ? <p className="mt-3 px-1 text-xs leading-relaxed text-[#555b4d] md:px-3">
          {active === 'ai' ? 'Pengaturan AI disimpan terpisah.' : 'Begitu disimpan, semua bagian konten yang kamu edit langsung tayang.'}
        </p> : <details className="mt-3 text-xs leading-relaxed text-[#555b4d]">
          <summary className="cursor-pointer px-3 py-2">Build &amp; file details</summary>
          <div className="space-y-2 px-3 py-2">
            <p>Content in <code>{active === 'ai' ? 'content/chat/*.md' : 'content/*.json'}</code></p>
            <p>Images in <code>public/images/cms/</code></p>
            <Button type="button" className="w-full" onClick={() => void runPublish()} disabled={publishing || !!saving}>{publishing ? 'Building…' : 'Build site'}</Button>
            <p>Builds the saved files locally. The live site stays unchanged.</p>
          </div>
        </details>}
      </aside>

      <main className="min-w-0"><fieldset className="min-w-0" disabled={!!saving}>{activePanel}</fieldset></main>
    </div>

    {publishOutput !== null && <div role="dialog" aria-modal="true" className="fixed inset-0 z-40 grid place-items-center bg-[#24352b]/45 p-4">
      <div className="max-h-[80dvh] w-full max-w-2xl overflow-hidden border border-[#ced0c2] bg-[#f4f3eb] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ced0c2] px-4 py-3">
          <h2 className="text-sm font-semibold">Build output</h2>
          <Button type="button" variant="quiet" onClick={() => setPublishOutput(null)} aria-label="Close"><X size={15} /></Button>
        </div>
        <pre className="max-h-[60dvh] overflow-auto whitespace-pre-wrap bg-[#1c2a22] p-4 text-xs leading-relaxed text-[#d7e0d2]">{publishOutput}</pre>
        <div className="flex justify-end border-t border-[#ced0c2] px-4 py-3"><Button type="button" onClick={() => setPublishOutput(null)}>Close</Button></div>
      </div>
    </div>}

    {notice && <div role="status" className={'fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 border px-4 py-2.5 text-sm shadow-lg ' + (notice.tone === 'ok' ? 'border-[#9fb08f] bg-[#eef3e2] text-[#35502f]' : 'border-[#c9a6a0] bg-[#f6e9e5] text-[#8c4a3f]')}>
      {notice.tone === 'ok' ? <CheckCircle size={16} /> : <WarningCircle size={16} />}
      {notice.text}
      {live && notice.tone === 'error' && <button type="button" aria-label="Tutup pesan" onClick={() => setNotice(null)}><X size={16} /></button>}
    </div>}
  </div>;
}
