'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PasswordField from '@/components/PasswordField';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function UpdatePassword() {
  const router = useRouter(); const [err, setErr] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr('');
    const { error } = await supabaseBrowser().auth.updateUser({ password: String(new FormData(e.currentTarget).get('password')) });
    if (error) setErr(error.message); else { router.push('/app'); router.refresh(); }
  }
  return (
    <main className="center card">
      <h2>Set your password</h2>
      <form onSubmit={submit}>
        <PasswordField label="New password (8+ characters)" auto="new-password" minLength={8} />
        {err && <p className="err">{err}</p>}
        <p><button>Save password</button></p>
      </form>
    </main>
  );
}
