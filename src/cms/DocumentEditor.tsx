import { useState } from 'react';
import { Button, Field, Select, TextArea } from './fields';

const names: Record<string, string> = {
  'Portfolio assistant': 'Identitas asisten', Scope: 'Batas topik', 'Answer style': 'Gaya jawaban',
  'Role clarifications': 'Peran di tiap proyek', 'Personal interests': 'Minat pribadi',
  'Public pages': 'Halaman publik', 'Short answers': 'Panduan jawaban singkat',
  profile: 'Profil', skills: 'Keahlian', projects: 'Proyek', education: 'Pendidikan',
  photography: 'Fotografi', services: 'Layanan', digiluh: 'DIGILUH',
};

type Props = { document: 'rules' | 'knowledge'; value: string; change: (text: string) => void };

export default function DocumentEditor({ document, value, change }: Props) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const limit = document === 'rules' ? 16000 : 48000;
  const headings = [...value.matchAll(/^(#{1,3})[ \t]+([^\r\n]+)(?:\r?\n|$)/gm)];
  const selected = Math.min(index, headings.length - 1);
  const current = headings[selected];
  const section = !full && current;
  const start = section ? current.index + current[0].length : 0;
  const end = section ? headings[selected + 1]?.index ?? value.length : value.length;
  const body = value.slice(start, end);
  const title = section ? current[2].trim() : '';
  const label = Object.hasOwn(names, title) ? names[title] : title;
  const count = value.length.toLocaleString('id-ID') + ' / ' + limit.toLocaleString('id-ID') + ' karakter';
  function edit(text: string) {
    if (section && !current[0].endsWith('\n') && text) text = '\n' + text;
    if (section && end < value.length && text && !text.endsWith('\n')) text += '\n';
    const next = value.slice(0, start) + text + value.slice(end);
    if (next.length <= limit) change(next);
  }
  return <div className="space-y-3">
    {headings.length > 0 && <div className="flex flex-wrap items-center gap-2">
      <Select aria-label="Pilih bagian" className="min-w-0 flex-1" value={section ? selected : -1}
        onChange={event => { setIndex(Number(event.target.value)); setFull(false); }}>
        <option disabled value={-1}>Pilih bagian</option>
        {headings.map((heading, i) => <option key={i} value={i}>
          {heading[1] === '###' ? 'FAQ · ' : ''}{Object.hasOwn(names, heading[2].trim()) ? names[heading[2].trim()] : heading[2]}
        </option>)}
      </Select>
      <Button type="button" aria-pressed={full} onClick={() => setFull(!full)}>{full ? 'Per bagian' : 'Markdown lengkap'}</Button>
    </div>}
    <Field label={section ? label : document + '.md'} hint={count}>
      <TextArea key={section ? index : 'full'} value={body} onChange={event => edit(event.target.value)}
        rows={section ? 10 : 16} maxLength={limit - value.length + body.length} spellCheck={false}
        className={'resize-y ' + (section ? '' : 'font-mono text-[.84rem]')} />
    </Field>
    {section && <p className="text-xs text-[#555b4d]">Kalau mau tambah bagian atau ganti judul, buka Markdown lengkap.</p>}
  </div>;
}
