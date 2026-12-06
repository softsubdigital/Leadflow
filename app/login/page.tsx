'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PasswordField from '@/components/PasswordField';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr('');
    const f = new FormData(e.currentTarget);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
    if (error) { setErr(error.message); setBusy(false); return; }
    const { data: { user } } = await sb.auth.getUser();
    const { data: p } = await sb.from('profiles').select('role').eq('id', user!.id).single();
    router.push(p?.role === 'super_admin' ? '/admin' : '/app'); router.refresh();
  }
  return (
    <main className="center card">
      <h2>Sign in</h2>
      <form onSubmit={submit}>
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" />
        <PasswordField />
        {err && <p className="err">{err}</p>}
        <p><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></p>
      </form>
      <p className="muted"><Link href="/forgot-password">Forgot password?</Link></p>
      <p className="muted">New here? <Link href="/register">Create a workspace</Link></p>
    </main>
  );
}
