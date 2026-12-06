'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';

// Handles both password-reset links and staff-invite links.
export default function Callback() {
  const router = useRouter(); const [msg, setMsg] = useState('');
  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser(); const url = new URL(location.href);
      const hash = new URLSearchParams(location.hash.slice(1));
      const qErr = url.searchParams.get('error'); if (qErr) { setMsg(qErr); return; }
      const code = url.searchParams.get('code'); let error: any = null;
      if (code) ({ error } = await sb.auth.exchangeCodeForSession(code));
      else if (hash.get('access_token')) ({ error } = await sb.auth.setSession({ access_token: hash.get('access_token')!, refresh_token: hash.get('refresh_token') || '' }));
      else error = { message: 'This link is missing its token.' };
      if (error) { setMsg(/PKCE|verifier/i.test(error.message || '') ? 'This link only works in the same browser it was requested from. Ask for a new link, or use Forgot password on the sign-in page.' : error.message || 'This link is invalid or has expired.'); return; }
      const next = url.searchParams.get('next');
      router.replace(next && next.startsWith('/') ? next : '/app');
    })();
  }, [router]);
  return <main className="center card">{msg ? <><h2>Link problem</h2><p className="err">{msg}</p><p><Link href="/forgot-password">Request a new link</Link></p></> : <p>Signing you in…</p>}</main>;
}
