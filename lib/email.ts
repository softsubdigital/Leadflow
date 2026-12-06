import { supabaseAdmin } from './supabase/admin';

export const esc = (s: any) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

// Shows the business name as the sender, for example "Prime Homes via LeadFlow", on our own verified address
function fromAddress(name?: string) {
  const base = process.env.EMAIL_FROM || 'LeadFlow <onboarding@resend.dev>';
  const addr = /<([^>]+)>/.exec(base)?.[1] || base;
  const clean = String(name || '').replace(/[<>"\r\n]/g, '').trim().slice(0, 60);
  return clean ? `${clean} via LeadFlow <${addr}>` : base;
}

// Sends through Resend. Does nothing if RESEND_API_KEY is not set, so the app still works without email.
export async function sendEmail(to: string | string[], subject: string, html: string, opts?: { replyTo?: string | null; fromName?: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || (Array.isArray(to) && !to.length)) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromAddress(opts?.fromName), ...(opts?.replyTo ? { reply_to: opts.replyTo } : {}), to, subject, html: html + '<p style="color:#888;font-size:12px;margin-top:24px">LeadFlow, powered by Bolgreen</p>' }),
    });
  } catch {}
}

export async function ownerEmails(businessId: string): Promise<string[]> {
  const db = supabaseAdmin();
  const { data } = await db.from('profiles').select('id').eq('business_id', businessId).eq('role', 'owner');
  const out: string[] = [];
  for (const p of data ?? []) {
    const { data: u } = await db.auth.admin.getUserById(p.id);
    if (u?.user?.email) out.push(u.user.email);
  }
  return out;
}

export async function userEmail(id: string) {
  const { data } = await supabaseAdmin().auth.admin.getUserById(id);
  return data?.user?.email || null;
}

export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || '';
