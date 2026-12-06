import { supabaseAdmin } from './supabase/admin';
import { sendEmail, ownerEmails, userEmail, esc, appUrl } from './email';
import { featuresOf } from './plans';

async function allowed(ids: string[], pick: (f: any) => boolean) {
  if (!ids.length) return new Set<string>();
  const { data } = await supabaseAdmin().from('businesses').select('id,plan,subscription_status').in('id', ids);
  return new Set((data ?? []).filter((b: any) => pick(featuresOf(b))).map((b: any) => b.id as string));
}

const group = (rows: any[]) => { const by: Record<string, any[]> = {}; rows.forEach((l) => (by[l.business_id] ||= []).push(l)); return by; };

// New enquiries nobody has replied to after an hour: email the owner and whoever it is assigned to
export async function sendUnreplied() {
  const db = supabaseAdmin(); const now = Date.now(); let n = 0;
  const { data } = await db.from('leads').select('id,business_id,name,phone,service,assigned_to').eq('status', 'new').is('first_contacted_at', null).eq('alert_sent', false)
    .lt('created_at', new Date(now - 3600000).toISOString()).gt('created_at', new Date(now - 172800000).toISOString());
  const grouped = group(data ?? []); const ok = await allowed(Object.keys(grouped), (f) => f.hourly);
  for (const [bid, ls] of Object.entries(grouped)) {
    if (!ok.has(bid)) continue;
    const to = new Set(await ownerEmails(bid));
    for (const l of ls) if (l.assigned_to) { const e = await userEmail(l.assigned_to); if (e) to.add(e); }
    await sendEmail([...to], `${ls.length} enquiry waiting for a reply`, `<p>These have had no reply for over an hour. A fast reply wins the sale.</p><ul>${ls.map((l) => `<li><b>${esc(l.name)}</b> ${esc(l.phone)} ${esc(l.service)}</li>`).join('')}</ul><p><a href="${appUrl()}/app/leads?status=new">Open leads</a></p>`);
    await db.from('leads').update({ alert_sent: true }).in('id', ls.map((l) => l.id)); n += ls.length;
  }
  return n;
}

// Morning list for owners: follow-ups due and enquiries untouched for a day
export async function sendDigest() {
  const db = supabaseAdmin(); const today = new Date().toISOString().slice(0, 10); const dayAgo = new Date(Date.now() - 86400000).toISOString();
  const { data: due } = await db.from('leads').select('id,business_id,name,phone,service,follow_up_date').in('status', ['new', 'contacted', 'qualified']).lte('follow_up_date', today);
  const { data: stale } = await db.from('leads').select('id,business_id,name,phone,service').eq('status', 'new').is('first_contacted_at', null).lt('created_at', dayAgo);
  const dueBy = group(due ?? []); const staleBy = group(stale ?? []);
  const ids = Array.from(new Set([...Object.keys(dueBy), ...Object.keys(staleBy)])); const ok = await allowed(ids, (f) => f.digest);
  for (const bid of ids) {
    if (!ok.has(bid)) continue;
    const li = (l: any) => `<li><b>${esc(l.name)}</b> ${esc(l.phone)} ${esc(l.service)}</li>`;
    const html = `${(dueBy[bid] || []).length ? `<p><b>Follow up today</b></p><ul>${dueBy[bid].map(li).join('')}</ul>` : ''}${(staleBy[bid] || []).length ? `<p><b>Never contacted</b></p><ul>${staleBy[bid].map(li).join('')}</ul>` : ''}<p><a href="${appUrl()}/app/leads">Open leads</a></p>`;
    await sendEmail(await ownerEmails(bid), 'Your leads to follow up today', html);
  }
}
