import { ArrowLeft } from '@phosphor-icons/react';
import { Button, Field, TextInput } from './fields';

export default function ProductionLogin({ busy, error, onLogin }: {
  busy: boolean; error?: string; onLogin: (password: string) => Promise<void>;
}) {
  return <main lang="id" className="grid min-h-dvh place-items-center bg-[#24352b] px-5 py-12 text-[#242920]">
    <div className="w-full max-w-[400px]">
      <a href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-[#f4f3eb]"><ArrowLeft /> Kembali ke portofolio</a>
      <form className="space-y-6 bg-[#f4f3eb] p-7 sm:p-9" onSubmit={event => {
        event.preventDefault();
        const password = new FormData(event.currentTarget).get('password');
        event.currentTarget.reset();
        void onLogin(String(password));
      }}>
        <div>
          <p className="text-3xl font-extrabold tracking-[-.085em]">arik.</p>
          <h1 className="mt-7 text-2xl font-semibold tracking-tight">Admin portofolio</h1>
          <p className="mt-1 text-sm text-[#555b4d]">Masuk untuk mengedit portofolio dan mengatur AI Chat.</p>
        </div>
        <Field label="Kata sandi"><TextInput type="password" name="password" autoComplete="current-password" required maxLength={256} /></Field>
        {error && <p role="alert" className="text-sm text-[#8c4a3f]">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy} className="w-full">{busy ? 'Memeriksa…' : 'Masuk'}</Button>
      </form>
    </div>
  </main>;
}
