import { revalidatePath } from 'next/cache';
import { getCtx, access } from '@/lib/session';
import { waLink, telLink } from '@/lib/util';
import { moneyStats, OPEN, span } from '@/lib/money';
import TemplateMenu from '@/components/TemplateMenu';

export default async function Queue() {
  const { supabase, business } = await getCtx();
  const { canWrite } = access(business);
  const { data } = await supabase.from('leads').select('*');
  const { data: tpls } = await supabase.from('message_templates').select('*').order('created_at', { ascending: true });
  const leads = data ?? []; const m = moneyStats(leads);
  const now = Date.now(); const today = new Date().toISOString().slice(0, 10);

  const items = leads.filter((l: any) => OPEN.includes(l.status)).map((l: any) => {
    const touch = new Date(l.last_contacted_at || l.created_at).getTime();
    const idle = (now - touch) / 86400000; const age = now - new Date(l.created_at).getTime();
    const bonus = Math.min(20, Number(l.value || 0) / 500000);
    if (l.follow_up_date && l.follow_up_date > today) return null; // snoozed
    if (l.follow_up_date && l.follow_up_date <= today) return { l, score: 100 + bonus, why: `Follow-up was due ${l.follow_up_date}` };
    if (l.status === 'new' && !l.first_contacted_at) return { l, score: 90 + bonus + Math.min(30, age / 7200000), why: `New enquiry, waiting ${span(age)} with no reply` };
    if (idle >= 3) return { l, score: 50 + bonus + idle, why: `No contact for ${Math.floor(idle)} days` };
    return null;
  }).filter(Boolean).sort((a: any, b: any) => b.score - a.score).slice(0, 40) as { l: any; score: number; why: string }[];

  const msg = (l: any) => {
    const first = String(l.name).split(' ')[0]; const what = l.service ? ` about ${l.service}` : '';
    if (l.status === 'new') return `Hello ${first}, thank you for contacting ${business.name}${what}. How can we help you today?`;
    if (l.status === 'qualified') return `Hello ${first}, following up${what} with ${business.name}. Are you ready to go ahead? I can help with the next step.`;
    return `Hello ${first}, just checking in from ${business.name}${what}. Are you still interested?`;
  };

  async function done(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    const id = String(f.get('id'));
    const { data: l } = await supabase.from('leads').select('status,first_contacted_at').eq('id', id).single(); if (!l) return;
    const stamp = new Date().toISOString();
    await supabase.from('leads').update({ last_contacted_at: stamp, first_contacted_at: l.first_contacted_at ?? stamp, status: l.status === 'new' ? 'contacted' : l.status, follow_up_date: null }).eq('id', id);
    await supabase.from('lead_activities').insert({ business_id: business.id, lead_id: id, user_id: profile.id, kind: 'contact', note: 'Followed up from the queue' });
    revalidatePath('/app/queue'); revalidatePath('/app');
  }
  async function snooze(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    const id = String(f.get('id')); const days = Math.min(14, Math.max(1, Number(f.get('days') || 2)));
    await supabase.from('leads').update({ follow_up_date: new Date(Date.now() + days * 86400000).toISOString().slice(0, 10) }).eq('id', id);
    await supabase.from('lead_activities').insert({ business_id: business.id, lead_id: id, user_id: profile.id, kind: 'note', note: `Snoozed for ${days} days` });
    revalidatePath('/app/queue'); revalidatePath('/app');
  }

  return (
    <>
      <h2>Today’s follow-ups</h2>
      <div className="card money"><div className="small">Money on the table</div><div className="amt">₦{m.openValue.toLocaleString('en-NG')}</div>
        <p>{m.openCount} open leads · {m.never} never contacted · {m.due} follow-ups due</p></div>
      {items.length === 0 ? <div className="card"><h3>You are all caught up 🎉</h3><p className="muted">No one is waiting on you right now. New enquiries and follow-ups will show up here.</p></div> : (
        <div className="card">
          <p className="muted small">Most urgent first. Tap WhatsApp (the message is ready for you), then tap “I followed up”.</p>
          {items.map(({ l, why }) => (
            <div className="item" key={l.id}>
              <div className="item-main"><b>{l.name}</b> <span className={`pill s-${l.status}`}>{l.status}</span>
                <div className="small err">{why}</div>
                <div className="muted small">{[l.service, l.location].filter(Boolean).join(' · ')}{Number(l.value) ? ` · ₦${Number(l.value).toLocaleString('en-NG')}` : ''}</div></div>
              <div className="item-side">
                <div className="acts">
                  {(l.whatsapp || l.phone) && <a className="btn wa sm" target="_blank" href={waLink(l.whatsapp || l.phone, msg(l))}>WhatsApp</a>}
                  <TemplateMenu lead={l} business={business} templates={tpls ?? []} />
                  {l.phone && <a className="btn ghost sm" href={telLink(l.phone)}>Call</a>}
                </div>
                {canWrite && <div className="acts">
                  <form action={done}><input type="hidden" name="id" value={l.id} /><button className="sm">I followed up</button></form>
                  <form action={snooze}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="days" value="2" /><button className="ghost sm">Snooze 2 days</button></form>
                </div>}
              </div>
            </div>))}
        </div>)}
    </>
  );
}
