import { notFound, redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendEmail, ownerEmails, esc, appUrl } from '@/lib/email';
import { waLink, SRC_LABEL } from '@/lib/util';
import { themeStyle } from '@/lib/theme';
import { fieldsOf } from '@/lib/forms';
import { featuresOf } from '@/lib/plans';
import { collectAll, parseFile } from '@/lib/uploads';
import { fill, DEFAULT_AUTOREPLY } from '@/lib/templates';
import Festive from '@/components/Festive';
import LeadFields from '@/components/LeadFields';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default async function Enquiry({ params, searchParams }: { params: { slug: string }; searchParams: { sent?: string; src?: string; err?: string } }) {
  const db = supabaseAdmin();
  const { data: b } = await db.from('businesses').select('*').eq('slug', params.slug).single();
  if (!b || b.status !== 'active') notFound();
  const fields = fieldsOf(b); const brand = featuresOf(b).branding; const fs: any = b.form_style || {};

  async function submit(f: FormData) {
    'use server';
    if (String(f.get('website') || '')) return; // honeypot: bots fill this
    const slug = String(f.get('slug') || '');
    const db = supabaseAdmin();
    const { data: b } = await db.from('businesses').select('*').eq('slug', slug).single();
    if (!b || b.status !== 'active') return;
    const fields = fieldsOf(b);
    const { data: ok } = await db.rpc('business_can_write', { bid: b.id });
    if (ok) {
      const t = (k: string, n: number) => String(f.get(k) || '').trim().slice(0, n) || null;
      const phone = t('phone', 40);
      const { values: custom, rejected } = await collectAll(f, fields, b.id);
      if (rejected) redirect(`/e/${slug}?err=file`);
      const lead = {
        business_id: b.id, source: SRC_LABEL[String(f.get('src') || '')] || 'Enquiry form', name: t('name', 120) || 'Unknown', phone, whatsapp: t('whatsapp', 40) || phone,
        email: t('email', 160), company: t('company', 120), location: t('location', 200), service: t('service', 120), contact_method: t('contact_method', 20), message: t('message', 2000), custom,
      };
      let canReply = false;
      if (lead.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email) && b.autoreply_on && featuresOf(b).autoreply) {
        const since = new Date(Date.now() - 86400000).toISOString();
        const { count: dupe } = await db.from('leads').select('id', { count: 'exact', head: true }).eq('business_id', b.id).eq('email', lead.email).gte('created_at', since);
        const { count: day } = await db.from('leads').select('id', { count: 'exact', head: true }).eq('business_id', b.id).gte('created_at', since);
        canReply = (dupe || 0) === 0 && (day || 0) < 100;
      }
      const { error } = await db.from('leads').insert(lead);
      if (!error && canReply) {
        const text = fill(b.autoreply_body || DEFAULT_AUTOREPLY.body, lead, b);
        await sendEmail(lead.email as string, fill(b.autoreply_subject || DEFAULT_AUTOREPLY.subject, lead, b), `<p>${esc(text).replace(/\n/g, '<br>')}</p>`, { replyTo: b.email, fromName: b.name });
      }
      const extra = fields.filter((c) => custom[c.key]).map((c) => `${esc(c.label)}: ${c.type === 'file' ? 'file attached (' + esc(parseFile(custom[c.key])?.name) + '), open it in your dashboard' : esc(custom[c.key])}`).join('<br>');
      const details = `<p><b>${esc(lead.name)}</b><br>Phone: ${esc(lead.phone)} · WhatsApp: ${esc(lead.whatsapp)} · ${esc(lead.email)}<br>Location: ${esc(lead.location)}<br>Interested in: ${esc(lead.service)}<br>From: ${esc(lead.source)}</p>${extra ? `<p>${extra}</p>` : ''}<p>${esc(lead.message)}</p>`;
      const to = await ownerEmails(b.id);
      if (!error) await sendEmail(to, `New enquiry from ${lead.name}`, `${details}<p><a href="${appUrl()}/app/leads">Open your leads</a></p>`);
      else if (error.message.includes('TRIAL_LEAD_LIMIT'))
        await sendEmail(to, 'An enquiry could not be saved: trial limit reached',
          `<p>Your free trial lead limit is full, so this enquiry was not saved to your leads. Details are below so you do not lose it.</p>${details}<p><a href="${appUrl()}/app/billing">Choose a plan</a> to remove the limit.</p>`);
    }
    redirect(`/e/${slug}?sent=1`);
  }

  return (
    <main className="enq" style={themeStyle(brand ? b.brand_color : null)}>
      <Festive scope="public" business={b} />
      <div className="head-card">{fs.logo !== false && b.logo_url && <img className="lg" src={b.logo_url} alt="" />}<h2 style={{ margin: 0 }}>{fs.title || b.name}</h2>
        <p>{fs.intro || b.description || 'Send us your enquiry and we will get back to you quickly.'}</p>{fs.address !== false && b.address && <p className="small">📍 {b.address}</p>}</div>
      {searchParams.err && <p className="err">Your file could not be uploaded. Use a PDF, image or Word file under 4 MB and try again.</p>}
      {searchParams.sent ? <div className="card"><h3 className="ok">Thank you! 🎉</h3><p>{fs.thanks || 'We have received your enquiry and will contact you soon.'}</p></div> : (
        <form action={submit} className="card">
          <LeadFields business={b} mode="public" single={fs.cols === 1} />
          <input type="hidden" name="src" value={searchParams.src || ''} />
          <input type="hidden" name="slug" value={params.slug} />
          <input name="website" tabIndex={-1} autoComplete="off" style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true" />
          <p><button>{fs.button || 'Send enquiry'}</button></p>
        </form>)}
      {fs.wa !== false && (b.whatsapp || b.phone) && <a className="btn wa fab" target="_blank" href={waLink(b.whatsapp || b.phone, `Hello ${b.name}, `)}>💬 Chat on WhatsApp</a>}
    </main>
  );
}
