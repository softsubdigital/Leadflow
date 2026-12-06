'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function Forgot() {
  const [sent, setSent] = useState(false); const [err, setErr] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr('');
    const email = String(new FormData(e.currentTarget).get('email'));
    const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/confirm` });
    if (error) setErr(error.message); else setSent(true);
  }
  return (
    <main className="center card">
      <h2>Reset your password</h2>
      {sent ? <p>If that email has an account, a reset link is on its way.</p> : (
        <form onSubmit={submit}>
          <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" />
          {err && <p className="err">{err}</p>}
          <p><button>Send reset link</button></p>
        </form>)}
      <p className="muted"><Link href="/login">Back to sign in</Link></p>
    </main>
  );
}
