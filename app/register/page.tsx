'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PasswordField from '@/components/PasswordField';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function Register() {
  const router = useRouter();
  const [err, setErr] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<'form' | 'code'>('form'); const [email, setEmail] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr(''); setNote('');
    const f = new FormData(e.currentTarget); const addr = String(f.get('email')).trim();
    const { data, error } = await supabaseBrowser().auth.signUp({
      email: addr, password: String(f.get('password')),
      options: { data: { business_name: String(f.get('business')), full_name: String(f.get('name')) }, emailRedirectTo: `${location.origin}/auth/confirm` },
    });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    if (data.user && data.user.identities && data.user.identities.length === 0) { setErr('That email already has an account. Please sign in instead.'); return; }
    if (data.session) { router.push('/app'); router.refresh(); return; } // email confirmation is switched off in Supabase
    setEmail(addr); setStep('code');
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr(''); setNote('');
    const token = String(new FormData(e.currentTarget).get('code')).replace(/\s/g, ''); const sb = supabaseBrowser();
    let { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
    if (error) ({ error } = await sb.auth.verifyOtp({ email, token, type: 'signup' }));
    setBusy(false);
    if (error) { setErr('That code did not work. Check it and try again, or ask for a new code.'); return; }
    router.push('/app'); router.refresh();
  }

  async function resend() {
    setErr(''); setNote('');
    const { error } = await supabaseBrowser().auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/auth/confirm` } });
    if (error) setErr(error.message); else setNote('A new code is on its way. Check your inbox and spam folder.');
  }

  if (step === 'code') return (
    <main className="center card">
      <h2>Check your email</h2>
      <p>We sent a confirmation code to <b>{email}</b>. Enter it below, or tap the link in the same email.</p>
      <form onSubmit={verify}>
        <label htmlFor="code">Confirmation code</label>
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required placeholder="123456" />
        {err && <p className="err">{err}</p>}{note && <p className="ok">{note}</p>}
        <p><button disabled={busy}>{busy ? 'Checking…' : 'Confirm and continue'}</button></p>
      </form>
      <p className="muted small">No email after a minute? Check spam, or <button type="button" className="ghost sm" onClick={resend}>send a new code</button> · <button type="button" className="ghost sm" onClick={() => { setStep('form'); setErr(''); setNote(''); }}>use a different email</button></p>
    </main>
  );
  return (
    <main className="center card">
      <h2>Create your workspace</h2>
      <p className="muted">30 days free. No card needed.</p>
      <form onSubmit={submit}>
        <label htmlFor="business">Business name</label><input id="business" name="business" required />
        <label htmlFor="name">Your name</label><input id="name" name="name" required autoComplete="name" />
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" />
        <PasswordField label="Password (8+ characters)" auto="new-password" minLength={8} />
        <label className="chk small" style={{ marginTop: '.6rem' }}><input type="checkbox" name="agree" required /> <span>I agree to the <Link href="/terms" target="_blank">Terms</Link> and <Link href="/privacy" target="_blank">Privacy Policy</Link></span></label>
        {err && <p className="err">{err}</p>}
        <p><button disabled={busy}>{busy ? 'Creating…' : 'Start free trial'}</button></p>
      </form>
      <p className="muted">Already have an account? <Link href="/login">Sign in</Link></p>
    </main>
  );
}
