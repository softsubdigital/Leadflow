import { redirect } from 'next/navigation';
import type { EmailOtpType } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase/server';

// Opens invite and password-reset links. It checks the token on the server, so the link works on any
// phone or browser (the older code-based links only work in the browser that asked for them).
export async function GET(req: Request) {
  const u = new URL(req.url);
  const token_hash = u.searchParams.get('token_hash'); const type = u.searchParams.get('type') as EmailOtpType | null; const code = u.searchParams.get('code');
  if (token_hash && type) {
    const { error } = await supabaseServer().auth.verifyOtp({ type, token_hash });
    if (!error) redirect(type === 'invite' || type === 'recovery' ? '/auth/update-password' : '/app');
    redirect(`/auth/callback?error=${encodeURIComponent(error.message)}`);
  }
  if (code) redirect(`/auth/callback?code=${encodeURIComponent(code)}&next=/auth/update-password`);
  redirect('/auth/callback?next=/auth/update-password'); // an older link that carries its token after the # sign
}
