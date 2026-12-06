import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { featuresOf } from '@/lib/plans';
import { startersFor, DEFAULT_AUTOREPLY, PLACEHOLDERS } from '@/lib/templates';
import Locked from '@/components/Locked';

export default async function TemplatesPage({ searchParams }: { searchParams: { saved?: string; err?: string } }) {
  const { supabase, profile, business } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const feat = featuresOf(business);
  const { data } = await supabase.from('message_templates').select('*').order('created_at', { ascending: true });
  const list = data ?? []; const full = list.length >= feat.msgTemplates;

  async function saveTemplate(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const id = String(f.get('id') || ''); const name = String(f.get('name') || '').trim().slice(0, 60); const body = String(f.get('body') || '').trim().slice(0, 1500);
    const channel = f.get('channel') === 'email' ? 'email' : 'whatsapp'; const subject = String(f.get('subject') || '').trim().slice(0, 150) || null;
    if (!name || !body) redirect('/app/settings/templates?err=empty');
    if (id) await supabase.from('message_templates').update({ name, body, channel, subject }).eq('id', id);
    else {
      const { count } = await supabase.from('message_templates').select('id', { count: 'exact', head: true });
      if ((count || 0) >= featuresOf(business).msgTemplates) redirect('/app/settings/templates?err=limit');
      await supabase.from('message_templates').insert({ business_id: business.id, name, body, channel, subject });
    }
    revalidatePath('/app/settings/templates');
    redirect('/app/settings/templates?saved=1');
  }
  async function deleteTemplate(f: FormData) {
    'use server';
    const { supabase, profile } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    await supabase.from('message_templates').delete().eq('id', String(f.get('id')));
    revalidatePath('/app/settings/templates');
    redirect('/app/settings/templates?saved=1');
  }
  async function addStarters() {
    'use server';
    const { supabase, business, profile } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const { data: have } = await supabase.from('message_templates').select('name');
    const names = new Set((have ?? []).map((t: any) => t.name)); const room = featuresOf(business).msgTemplates - (have?.length || 0);
    const add = startersFor(business.industry).filter((s) => !names.has(s.name)).slice(0, Math.max(0, room)).map((s) => ({ ...s, business_id: business.id }));
    if (add.length) await supabase.from('message_templates').insert(add);
    revalidatePath('/app/settings/templates');
    redirect(`/app/settings/templates?saved=1${add.length ? '' : '&err=limit'}`);
  }
  async function saveAutoreply(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    if (!featuresOf(business).autoreply) redirect('/app/settings/templates?err=locked');
    await supabaseAdmin().from('businesses').update({
      autoreply_on: f.get('on') === 'on', autoreply_subject: String(f.get('subject') || '').trim().slice(0, 150) || null, autoreply_body: String(f.get('body') || '').trim().slice(0, 1500) || null,
    }).eq('id', business.id);
    revalidatePath('/app/settings/templates');
    redirect('/app/settings/templates?saved=1');
  }

  return (
    <>
      <h2>Settings</h2>
      <div className="tabs"><Link href="/app/settings">Business &amp; look</Link><Link href="/app/settings/forms">Forms &amp; fields</Link><Link href="/app/settings/plan">Plan &amp; features</Link><Link className="on" href="/app/settings/templates">Templates</Link><Link href="/app/settings/festive">Festive</Link></div>
      {searchParams.saved && <p className="ok">Saved.</p>}
      {searchParams.err === 'limit' && <p className="err">Your plan allows {feat.msgTemplates > 50 ? 'unlimited' : feat.msgTemplates} templates, and you have reached it. <Link href="/app/billing">See plans</Link></p>}
      {searchParams.err === 'empty' && <p className="err">Please give the template a name and a message.</p>}
      {searchParams.err === 'locked' && <p className="err">The auto-reply is on the Business plan. <Link href="/app/billing">Upgrade to unlock</Link></p>}

      <div className="card"><h3>Saved message templates</h3>
        <p className="muted small">Write a message once and reuse it. On any lead, tap <b>Templates</b> to open WhatsApp or your email app with the message ready. Blanks that fill in automatically: {PLACEHOLDERS}.</p>
        {!full && <form action={addStarters}><button className="ghost sm">Add starter templates{business.industry ? ` for ${business.industry}` : ''}</button></form>}
        {list.length === 0 && <p className="muted">No templates yet.</p>}
        {list.map((t: any) => (
          <details key={t.id} style={{ borderTop: '1px solid var(--line)', padding: '.6rem 0' }}>
            <summary style={{ cursor: 'pointer' }}><b>{t.channel === 'email' ? '✉️' : '💬'} {t.name}</b></summary>
            <form action={saveTemplate}><input type="hidden" name="id" value={t.id} />
              <div className="row"><div><label htmlFor={'n' + t.id}>Name</label><input id={'n' + t.id} name="name" defaultValue={t.name} required /></div>
                <div><label htmlFor={'c' + t.id}>Send by</label><select id={'c' + t.id} name="channel" defaultValue={t.channel}><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select></div></div>
              <label htmlFor={'s' + t.id}>Email subject (email only)</label><input id={'s' + t.id} name="subject" defaultValue={t.subject || ''} />
              <label htmlFor={'b' + t.id}>Message</label><textarea id={'b' + t.id} name="body" rows={5} defaultValue={t.body} required />
              <p><button className="sm">Save changes</button></p></form>
            <form action={deleteTemplate}><input type="hidden" name="id" value={t.id} /><button className="ghost sm">Delete</button></form>
          </details>))}
      </div>

      {!full && (
        <form action={saveTemplate} className="card"><h3>New template</h3>
          <div className="row"><div><label htmlFor="nn">Name</label><input id="nn" name="name" required placeholder="e.g. Viewing reminder" /></div>
            <div><label htmlFor="nc">Send by</label><select id="nc" name="channel"><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select></div></div>
          <label htmlFor="ns">Email subject (email only)</label><input id="ns" name="subject" />
          <label htmlFor="nb">Message</label><textarea id="nb" name="body" rows={4} required placeholder="Hello {first_name}, ..." />
          <p><button>Save template</button></p></form>)}

      {feat.autoreply ? (
        <form action={saveAutoreply} className="card"><h3>Auto-reply to new enquiries</h3>
          <p className="muted small">When someone sends your public enquiry form with an email address, we email them this message straight away. It is sent once per person each day, and replies go to your business email{business.email ? ` (${business.email})` : ', which you have not set yet. Add it under Business & look so replies reach you'}.</p>
          <label className="chk"><input type="checkbox" name="on" defaultChecked={!!business.autoreply_on} /> Turn on the auto-reply</label>
          <label htmlFor="as">Subject</label><input id="as" name="subject" maxLength={150} placeholder={DEFAULT_AUTOREPLY.subject} defaultValue={business.autoreply_subject || ''} />
          <label htmlFor="ab">Message</label><textarea id="ab" name="body" rows={6} maxLength={1500} placeholder={DEFAULT_AUTOREPLY.body} defaultValue={business.autoreply_body || ''} />
          <p className="small muted">Leave the boxes empty to use the standard wording shown in grey.</p>
          <p><button>Save auto-reply</button></p></form>
      ) : <Locked feature="Auto-reply email" need="business" owner={true} text="Automatically thank every new enquirer by email, written in your own words." />}
    </>
  );
}
