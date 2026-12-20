import { usePortfolio } from '../content/portfolio';
import { ArrowUp, ArrowUpRight, ChatCircleDots, Trash, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLanguage } from '../content/language';
import ArikSprout from './ArikSprout';
import '../styles/chat.css';

type Turn = { role: 'user' | 'assistant'; content: string; source?: 'ai' | 'faq' };

function Answer({ text, close }: { text: string; close: () => void }) {
  const { sitePaths } = usePortfolio();
  return text.split(/(\/(?:work\/[a-z0-9-]+|[a-z-]+))\b/g).map((part, index) =>
    sitePaths.includes(part)
      ? <Link key={index} to={part} onClick={close}>{part}<ArrowUpRight size={13} aria-hidden /></Link>
      : part);
}

export function LanguageToggle() {
  const { language, toggle } = useLanguage();
  const id = language === 'id';
  return <button className="language-toggle" type="button" onClick={toggle}
      aria-label={id ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'} title={id ? 'English' : 'Bahasa Indonesia'}>
      <span data-active={!id}>EN</span><span aria-hidden>/</span><span data-active={id}>ID</span>
    </button>;
}

export default function PortfolioChat() {
  const { language } = useLanguage();
  const id = language === 'id';
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  return <>
    <button ref={launcher} className="ask-trigger" type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog"
      aria-label={id ? 'Tanya AI tentang Arik' : 'Ask AI about Arik'}>
      <ChatCircleDots size={23} weight="bold" aria-hidden /><span>{id ? 'Tanya AI' : 'Ask AI'}</span>
    </button>
    {open && <ChatPanel close={() => {
      setOpen(false);
      launcher.current?.focus({ preventScroll: true });
    }} />}
  </>;
}

function ChatPanel({ close }: { close: () => void }) {
  const { language } = useLanguage();
  const id = language === 'id';
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const questions = id
    ? ['Arik sekarang kerja di mana?', 'Proyek apa aja yang pernah Arik bikin?', 'Kalau bikin aplikasi, Arik pakai apa?']
    : ['Where does Arik work?', 'What’s Arik been building lately?', 'What tech does he use?'];

  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    input.current?.focus();
    return () => { active.current?.abort(); panel.close(); };
  }, []);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [turns, busy, error]);

  function dismiss() {
    const panel = dialog.current;
    if (!panel || panel.dataset.closing) return;
    active.current?.abort();
    panel.dataset.closing = 'true';
    const exit = panel.getAnimations().find(animation => animation instanceof CSSAnimation && animation.animationName === 'chat-out');
    const finish = () => panel.close();
    if (exit) void exit.finished.then(finish, finish);
    else finish();
  }

  async function ask(question: string) {
    const content = question.trim();
    if (active.current || dialog.current?.dataset.closing || !content) return;
    const request = new AbortController();
    active.current = request;
    const pending: Turn[] = [...turns, { role: 'user', content }];
    setBusy(true);
    setDraft('');
    setError('');
    setTurns(pending);
    input.current?.focus();
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', signal: request.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, messages: pending.slice(-7).map(({ role, content }) => ({ role, content })) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      if (!result.answer || typeof result.answer !== 'string') throw new Error();
      setTurns([...pending, { role: 'assistant', content: result.answer, source: result.source }]);
    } catch (err) {
      if (request.signal.aborted) return;
      setTurns(turns);
      setDraft(content);
      setError(err instanceof Error && ['502', '503', '504'].includes(err.message)
        ? id ? 'Aku belum bisa jawab. Coba lagi sebentar, ya.' : 'I can’t reply right now. Try again in a moment.'
        : err instanceof Error && err.message === '429'
        ? id ? 'Tunggu sebentar, ya. Coba lagi dalam satu menit.' : 'Too many questions. Try again in a minute.'
        : id ? 'Pesanmu belum terkirim. Coba kirim lagi, ya.' : 'Your message didn’t go through. Try sending it again.');
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  return <dialog className="portfolio-chat" ref={dialog} onClose={close} onCancel={event => { event.preventDefault(); dismiss(); }} aria-labelledby="chat-title"
    onClick={e => { if (e.target === e.currentTarget) dismiss(); }} data-lenis-prevent="">
    <div className="chat-body">
      <header>
        <ArikSprout />
        <h2 id="chat-title">{id ? 'Tentang Arik' : 'About Arik'}</h2>
        {turns.length > 0 && <button type="button" disabled={busy} aria-label={id ? 'Hapus percakapan' : 'Clear chat'} onClick={() => { setTurns([]); setError(''); input.current?.focus(); }}><Trash size={19} /></button>}
        <button type="button" onClick={dismiss} aria-label={id ? 'Tutup percakapan' : 'Close chat'}><X size={21} /></button>
      </header>
      <div className="chat-log" ref={log} role="log" aria-live="polite">
        {!turns.length && <div className="chat-welcome">
          <h3 className="display">{id ? 'Mau tanya apa soal Arik?' : 'Curious about Arik?'}</h3>
          <p>{id ? 'Aku asisten AI Arik. Kamu bisa tanya soal kerjaan, proyek, atau hobinya.' : 'I’m Arik’s AI assistant. Ask me about his work, his side projects, or the photos he takes on walks.'}</p>
          {questions.map(q => <button type="button" key={q} onClick={() => ask(q)}>{q}<ArrowUpRight size={17} aria-hidden /></button>)}
        </div>}
        {turns.map((turn, i) => <div key={i} className={'chat-' + turn.role}>
          {turn.role === 'assistant' && <small>{turn.source === 'faq' ? (id ? 'FAQ lokal' : 'Local FAQ') : 'AI'}</small>}
          <p>{turn.role === 'user' ? turn.content : <Answer text={turn.content} close={close} />}</p>
        </div>)}
        {busy && <p role="status" className="chat-thinking">
          <span aria-hidden="true"><i /><i /><i /></span>
          {id ? 'Sebentar, ya…' : 'One moment…'}
        </p>}
        {error && <p role="alert">{error}</p>}
      </div>
      <form onSubmit={event => { event.preventDefault(); void ask(draft); }}>
        <div>
          <input ref={input} value={draft} placeholder={id ? 'Tanya soal Arik…' : 'Ask about Arik…'}
            aria-label={id ? 'Pertanyaan' : 'Question'} onChange={e => setDraft(e.target.value)} maxLength={600} readOnly={busy} autoComplete="off" />
          <button type="submit" disabled={busy || !draft.trim()} aria-label={id ? 'Kirim' : 'Send'}><ArrowUp size={20} weight="bold" /></button>
        </div>
        <small>{id ? 'Pesanmu dikirim ke penyedia AI. Jangan kirim data pribadi, ya.' : 'Your messages go to an AI provider. Leave out personal details.'}</small>
      </form>
    </div>
  </dialog>;
}
