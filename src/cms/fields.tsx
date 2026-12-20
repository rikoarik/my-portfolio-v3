import { useId, useRef, useState, type ReactNode } from 'react';
import { Plus, Trash, UploadSimple, X } from '@phosphor-icons/react';
import type { Asset } from '../content/projects';
import { uploadImage } from './api';

const inputClass = 'w-full rounded-[2px] border border-[#ced0c2] bg-white/70 px-3 py-2 text-sm text-[#242920] outline-none transition placeholder:text-[#8a8e80] focus:border-[#3d533d] focus:bg-white disabled:opacity-50';
const labelClass = 'block text-[.68rem] font-semibold uppercase tracking-[.14em] text-[#555b4d]';

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={'block ' + className}>
    <span className={labelClass}>{label}</span>
    <span className="mt-1.5 block">{children}</span>
    {hint && <span className="mt-1 block text-xs text-[#6b7063]">{hint}</span>}
  </label>;
}

export function TextInput({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={inputClass + ' ' + className} />;
}

export function TextArea({ className = '', rows = 4, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} rows={rows} className={inputClass + ' leading-relaxed ' + className} />;
}

export function Select({ className = '', ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={inputClass + ' ' + className} />;
}

export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="inline-flex items-center gap-2 text-sm text-[#242920]">
    <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="size-4 accent-[#3d533d]" />
    {label}
  </label>;
}

export function Button({ variant = 'default', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary' | 'quiet' | 'danger' }) {
  const style = variant === 'primary'
    ? 'bg-[#24352b] text-[#f4f3eb] hover:bg-[#3d533d]'
    : variant === 'danger'
      ? 'border border-[#c9a6a0] text-[#8c4a3f] hover:bg-[#f3e4e0]'
      : variant === 'quiet'
        ? 'text-[#555b4d] hover:bg-[#e8eadc]'
        : 'border border-[#ced0c2] bg-white/60 text-[#242920] hover:bg-white';
  return <button {...props} className={'inline-flex items-center justify-center gap-2 rounded-[2px] px-3 py-2 text-sm font-medium transition disabled:cursor-default disabled:opacity-45 ' + style + ' ' + className} />;
}

export function Panel({ title, description, children, action }: { title: string; description?: string; children: ReactNode; action?: ReactNode }) {
  return <section className="border border-[#ced0c2] bg-white/45">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[#ced0c2] px-4 py-3 md:px-5">
      <div>
        <h2 className="text-base font-semibold tracking-[-.01em]">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-[#6b7063]">{description}</p>}
      </div>
      {action}
    </header>
    <div className="space-y-4 p-4 md:p-5">{children}</div>
  </section>;
}

export function StringList({ label, values, onChange, placeholder = 'Add an item', hint }: { label: string; values: string[]; onChange: (values: string[]) => void; placeholder?: string; hint?: string }) {
  const [draft, setDraft] = useState('');
  function add() {
    const value = draft.trim();
    if (!value) return;
    onChange([...values, value]);
    setDraft('');
  }
  return <div>
    <span className={labelClass}>{label}</span>
    {hint && <span className="mt-1 block text-xs text-[#6b7063]">{hint}</span>}
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {values.map((value, index) => <li key={value + index} className="inline-flex items-center gap-1 border border-[#ced0c2] bg-[#f7f7f0] py-1 pl-2.5 pr-1 text-xs">
        {value}
        <button type="button" onClick={() => onChange(values.filter((_, i) => i !== index))} aria-label={'Remove ' + value} className="grid size-5 place-items-center text-[#6b7063] hover:text-[#8c4a3f]"><X size={12} /></button>
      </li>)}
    </ul>
    <div className="mt-2 flex gap-1.5">
      <TextInput value={draft} placeholder={placeholder} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add(); } }} />
      <Button type="button" onClick={add} aria-label={'Add ' + label}><Plus size={14} /></Button>
    </div>
  </div>;
}

export function PairList({ label, items, fields, onChange, addLabel }: { label: string; items: { label: string; href: string }[]; fields: [string, string]; onChange: (items: { label: string; href: string }[]) => void; addLabel?: string }) {
  return <div>
    <span className={labelClass}>{label}</span>
    <div className="mt-2 space-y-1.5">
      {items.map((item, index) => <div key={index} className="flex gap-1.5">
        <TextInput aria-label={fields[0]} value={item.label} placeholder={fields[0]} onChange={event => onChange(items.map((entry, i) => i === index ? { ...entry, label: event.target.value } : entry))} />
        <TextInput aria-label={fields[1]} value={item.href} placeholder={fields[1]} onChange={event => onChange(items.map((entry, i) => i === index ? { ...entry, href: event.target.value } : entry))} />
        <Button type="button" variant="quiet" aria-label="Remove link" onClick={() => onChange(items.filter((_, i) => i !== index))}><Trash size={15} /></Button>
      </div>)}
    </div>
    <Button type="button" className="mt-2" onClick={() => onChange([...items, { label: '', href: '' }])}><Plus size={13} /> {addLabel ?? 'Add row'}</Button>
  </div>;
}

export function AssetField({ label, value, onChange, hint, presentation = false }: { label: string; value?: Asset; onChange: (asset: Asset | undefined) => void; hint?: string; presentation?: boolean }) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const result = await uploadImage(file);
      onChange({
        src: result.src,
        small: result.small,
        alt: value?.alt ?? '',
        width: result.width,
        height: result.height,
        isConcept: false,
        provenance: result.provenance,
      });
      setOpen(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return <div className="border border-dashed border-[#c3c6b7] bg-[#f7f7f0] p-3">
    <div className="flex flex-wrap items-start gap-3">
      <div className="relative h-24 w-36 shrink-0 overflow-hidden border border-[#ced0c2] bg-[#e8eadc]">
        {value?.src ? <img src={value.src} alt={value.alt} className={value.framing === 'contain' ? 'h-full w-full object-contain' : 'h-full w-full object-cover'} /> : <span className="grid h-full place-items-center text-xs text-[#8a8e80]">No image</span>}
        {busy && <span className="absolute inset-0 grid place-items-center bg-[#24352b]/60 text-xs text-[#f4f3eb]">Uploading…</span>}
      </div>
      <div className="min-w-[12rem] flex-1 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[.68rem] font-semibold uppercase tracking-[.14em] text-[#555b4d]">{label}</span>
          {value && <button type="button" className="text-xs text-[#8c4a3f] underline-offset-2 hover:underline" onClick={() => onChange(undefined)}>Remove</button>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" onClick={() => fileRef.current?.click()} disabled={busy}><UploadSimple size={14} /> {value ? 'Replace' : 'Upload'}</Button>
          <Button type="button" variant="quiet" onClick={() => setOpen(open => !open)}>{open ? 'Hide fields' : 'Edit fields'}</Button>
          <input ref={fileRef} id={inputId} type="file" accept="image/*" className="hidden" onChange={event => void pick(event.target.files?.[0])} />
        </div>
        {value?.alt !== undefined && !open && <p className="line-clamp-2 text-xs text-[#6b7063]">{value.alt || 'No alt text yet.'}</p>}
        {error && <p className="text-xs text-[#8c4a3f]">{error}</p>}
      </div>
    </div>
    {open && <div className="mt-3 grid gap-3 border-t border-[#d8dacd] pt-3 sm:grid-cols-2">
      <Field label="Alt text" hint="Describe the image for screen readers." className="sm:col-span-2">
        <TextInput value={value?.alt ?? ''} onChange={event => value && onChange({ ...value, alt: event.target.value })} placeholder="What the image shows" />
      </Field>
      <Field label="Width">
        <TextInput type="number" min={1} value={value?.width ?? ''} onChange={event => value && onChange({ ...value, width: Number(event.target.value) || 1 })} />
      </Field>
      <Field label="Height">
        <TextInput type="number" min={1} value={value?.height ?? ''} onChange={event => value && onChange({ ...value, height: Number(event.target.value) || 1 })} />
      </Field>
      <Field label="File path" className="sm:col-span-2" hint={import.meta.env.PROD ? 'Gunakan tautan gambar hasil unggahan atau alamat gambar di /images/.' : 'Uploaded files live under /images/cms/. You can point at any existing image too.'}>
        <TextInput value={value?.src ?? ''} onChange={event => value && onChange({ ...value, src: event.target.value, small: undefined, medium: undefined, large: undefined })} />
      </Field>
      <Field label="Provenance" className="sm:col-span-2">
        <TextInput value={value?.provenance ?? ''} onChange={event => value && onChange({ ...value, provenance: event.target.value })} />
      </Field>
      {presentation && value && <>
        <Field label="Caption" className="sm:col-span-2">
          <TextInput value={value.caption ?? ''} onChange={event => onChange({ ...value, caption: event.target.value || undefined })} />
        </Field>
        <Checkbox label="Keep the full image visible" checked={value.framing === 'contain'} onChange={checked => onChange({ ...value, framing: checked ? 'contain' : undefined })} />
      </>}
      {hint && <p className="text-xs text-[#6b7063] sm:col-span-2">{hint}</p>}
    </div>}
  </div>;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="border border-dashed border-[#c3c6b7] px-4 py-6 text-center text-sm text-[#6b7063]">{children}</p>;
}
