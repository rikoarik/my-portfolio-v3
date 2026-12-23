import DocumentEditor from './DocumentEditor';
import { useState } from 'react';
import { Button, Checkbox, Field, Panel, TextInput } from './fields';
import type { AiSettings } from './types';

type Props = { value: AiSettings; onChange: (value: AiSettings) => void; saving: boolean; production?: boolean };

export default function AiPanel({ value, onChange, saving, production }: Props) {
  const [editor, setEditor] = useState<'rules' | 'knowledge'>('rules');
  const update = (patch: Partial<AiSettings>) => onChange({ ...value, ...patch });
  const rules = editor === 'rules';
  const [showConnection] = useState(() => !value.hasKey || !value.model);
  const ready = !value.removeKey && (value.hasKey || value.apiKey?.trim()) && value.model.trim();
  return <fieldset disabled={saving} className="min-w-0 space-y-5">
    <div>
      <h1 className="text-2xl font-semibold tracking-[-.04em]">AI Chat</h1>
      <p className="mt-1 text-sm text-[#555b4d]">{production ? 'Begitu kamu klik Simpan, chat langsung pakai pengaturan baru.' : 'Ini khusus chat lokal. Untuk mengubah chat di website, buka arklabs.my.id/admin.'}</p>
    </div>
    <details className="border border-[#ced0c2] bg-white/45" open={showConnection}>
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
        Koneksi AI <span className="ml-2 break-all font-normal text-[#555b4d]">{value.model || 'Atur penyedia dan model'}</span>
      </summary>
    <Panel title="OpenAI Chat Completions"
      action={<span className={'rounded-full px-3 py-1 text-xs font-medium ' + (ready ? 'bg-[#dce9a3]' : 'bg-[#e8eadc]')}>
        {ready ? 'Konfigurasi lengkap' : production ? 'Koneksi belum lengkap' : 'Mode FAQ lokal'}
      </span>}>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Field label="Base URL" hint="Cukup sampai versi API, misalnya /v1. Hapus /chat/completions kalau ada.">
          <TextInput type="url" placeholder="https://api.openai.com/v1" value={value.baseUrl} spellCheck={false}
            onChange={e => update({ baseUrl: e.target.value })} maxLength={2048} />
        </Field>
        <Field label="Model" hint="Salin nama model dari penyedia AI.">
          <TextInput value={value.model} placeholder="Nama model" spellCheck={false}
            onChange={e => update({ model: e.target.value })} maxLength={256} />
        </Field>
      </div>
      <Field label="API key" hint={value.removeKey ? (production ? 'Kalau kunci dihapus, chat baru bisa menjawab lagi setelah kamu isi kunci baru.' : 'Setelah kamu simpan, chat akan pakai FAQ lokal.')
        : value.hasKey ? 'Kosongkan kalau masih pakai kunci lama. Kalau ganti penyedia, isi kunci baru atau hapus yang lama.'
        : production ? 'Server mengenkripsi kunci ini. Setelah disimpan, kamu nggak bisa melihatnya lagi.' : 'Kunci disimpan di komputer ini. Setelah disimpan, kamu nggak bisa melihatnya lagi.'}>
        <TextInput type="password" autoComplete="new-password" spellCheck={false} disabled={value.removeKey}
          placeholder={value.hasKey ? 'Kunci tersimpan' : 'Masukkan API key'} value={value.apiKey ?? ''}
          onChange={e => update({ apiKey: e.target.value })} maxLength={4096} />
      </Field>
      {value.hasKey && <Checkbox label="Hapus kunci saat disimpan" checked={!!value.removeKey}
        onChange={removeKey => update({ removeKey, apiKey: '' })} />}
    </Panel>
    </details>
    <Panel title="Panduan asisten" description="Penyedia AI menerima kedua dokumen ini. Jangan masukkan data pribadi."
      action={<div className="flex gap-1.5">
        {(['rules', 'knowledge'] as const).map(key => <Button key={key} type="button" aria-pressed={editor === key}
          variant={editor === key ? 'primary' : 'default'} onClick={() => setEditor(key)}>
          {key === 'rules' ? 'Rules' : 'Knowledge'}
        </Button>)}
      </div>}>
      <p className="text-sm text-[#555b4d]">{rules
        ? 'Tentukan cara AI menjawab, topik yang boleh dibahas, dan apa yang harus dikatakan kalau AI belum tahu jawabannya.'
        : 'AI sudah membaca profil, proyek, dan layananmu. Di sini kamu bisa menambahkan detail, misalnya bagian yang kamu kerjakan di tiap proyek.'}</p>
      <DocumentEditor key={editor} document={editor} value={value[editor]} change={text => update({ [editor]: text })} />
    </Panel>
  </fieldset>;
}
