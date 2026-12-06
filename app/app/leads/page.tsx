import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx, access } from '@/lib/session';
import { waLink, telLink, SOURCES } from '@/lib/util';
import { fieldsOf } from '@/lib/forms';
import { collectAll, signAll, parseFile } from '@/lib/uploads';
import { sendEmail, userEmail, esc, appUrl } from '@/lib/email';
import LeadFields from '@/components/LeadFields';
import TemplateMenu from '@/components/TemplateMenu';

const STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'];
const span = (ms: number) => (ms < 3600000 ? Math.max(1, Math.round(ms / 60000)) + ' min' : ms < 86400000 ? Math.round(ms / 3600000) + ' h' : Math.round(ms / 86400000) + ' days');

async function log(supabase: any, businessId: string, leadId: string, userId: string, kind: string, note: string | null) {
  await supabase.from('lead_activities').insert({ business_id: businessId, lead_id: leadId, user_id: userId, kind, note });
}

export default async function Leads({ searchParams }: { searchParams: { err?: string; status?: string; q?: string; mine?: string } }) {
  const { supabase, business, profile } = await getCtx();
  const { canWrite } = access(business); const owner = profile.role === 'owner';
  const { data } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
  const { data: acts } = await supabase.from('lead_activities').select('*').order('created_at', { ascending: false }).limit(500);
  const { data: team } = await supabase.from('profiles').select('id,role,full_name').eq('business_id', business.id);
  const { data: tpls } = await supabase.from('message_templates').select('*').order('created_at', { ascending: true });
  const nameOf = (id?: string) => { const m = (team ?? []).find((t: any) => t.id === id); return m ? m.full_name || (m.role === 'owner' ? 'Owner' : 'Staff') : ''; };
  const all = data ?? []; const cfields = fieldsOf(business); const files = await signAll(all, cfields);
  const st = searchParams.status || ''; const q = (searchParams.q || '').toLowerCase(); const mine = searchParams.mine === '1';
  const leads = all.filter((l: any) => (!st || l.status === st) && (!mine || l.assigned_to === profile.id) && (!q || [l.name, l.phone, l.email, l.company, l.service].join(' ').toLowerCase().includes(q)));
  const { data: limitRaw } = await supabase.rpc('trial_lead_limit');
  const limit = Number(limitRaw) || 0;
  const limited = business.subscription_status === 'trialing' && limit > 0;
  const used = business.leads_created ?? 0; const full = limited && used >= limit;
  const LL = business.lead_label || 'Leads'; const now = Date.now();

  async function addLead(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    const t = (k: string, n = 300) => String(f.get(k) || '').trim().slice(0, n) || null;
    const phone = t('phone', 40);
    const { values, rejected } = await collectAll(f, fieldsOf(business), business.id);
    if (rejected) redirect('/app/leads?err=file');
    const { data: row, error } = await supabase.from('leads').insert({
      business_id: business.id, name: t('name', 120), phone, whatsapp: t('whatsapp', 40) || phone, email: t('email', 160),
      company: t('company', 120), location: t('location', 200), service: t('service', 120), source: t('source', 40) || 'Other',
      contact_method: t('contact_method', 20), custom: values, priority: t('priority', 10) || 'medium', value: Number(f.get('value') || 0),
      follow_up_date: t('follow_up_date', 10), message: t('message', 2000), assigned_to: profile.id,
    }).select('id').single();
    revalidatePath('/app/leads');
    if (error) redirect(`/app/leads?err=${error.message.includes('TRIAL_LEAD_LIMIT') ? 'limit' : 'fail'}`);
    if (row) await log(supabase, business.id, row.id, profile.id, 'created', 'Added manually');
  }
  async function setStatus(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    const id = String(f.get('id')), status = String(f.get('status'));
    const { data: l } = await supabase.from('leads').select('status,first_contacted_at').eq('id', id).single();
    if (!l || l.status === status) return;
    const patch: any = { status }; const stamp = new Date().toISOString();
    if (['contacted', 'qualified', 'won'].includes(status)) { patch.last_contacted_at = stamp; if (!l.first_contacted_at) patch.first_contacted_at = stamp; }
    await supabase.from('leads').update(patch).eq('id', id);
    await log(supabase, business.id, id, profile.id, 'status', `${l.status} → ${status}`);
    revalidatePath('/app/leads');
  }
  async function contactOrNote(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    const id = String(f.get('id')); const note = String(f.get('note') || '').trim().slice(0, 500) || null; const kind = String(f.get('kind'));
    if (kind === 'contact') {
      const { data: l } = await supabase.from('leads').select('status,first_contacted_at').eq('id', id).single(); if (!l) return;
      const stamp = new Date().toISOString();
      await supabase.from('leads').update({ last_contacted_at: stamp, first_contacted_at: l.first_contacted_at ?? stamp, status: l.status === 'new' ? 'contacted' : l.status }).eq('id', id);
      await log(supabase, business.id, id, profile.id, 'contact', note || 'Contacted');
    } else if (note) await log(supabase, business.id, id, profile.id, 'note', note);
    revalidatePath('/app/leads');
  }
  async function assign(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    if (profile.role !== 'owner') return;
    const id = String(f.get('id')); const to = String(f.get('to') || '') || null;
    const { data: l } = await supabase.from('leads').select('name,phone,service').eq('id', id).single(); if (!l) return;
    await supabase.from('leads').update({ assigned_to: to }).eq('id', id);
    let who = 'nobody';
    if (to) {
      const { data: m } = await supabase.from('profiles').select('full_name,role').eq('id', to).single(); who = m?.full_name || m?.role || 'staff';
      if (to !== profile.id) { const em = await userEmail(to); if (em) await sendEmail(em, 'A lead was assigned to you', `<p><b>${esc(l.name)}</b> ${esc(l.phone)} ${esc(l.service)} was assigned to you at ${esc(business.name)}.</p><p><a href="${appUrl()}/app/leads?mine=1">Open my leads</a></p>`); }
    }
    await log(supabase, business.id, id, profile.id, 'assign', `Assigned to ${who}`);
    revalidatePath('/app/leads');
  }
  async function convert(f: FormData) {
    'use server';
    const { supabase, business } = await getCtx();
    const id = String(f.get('id'));
    const { data: l } = await supabase.from('leads').select('*').eq('id', id).single();
    if (!l) return;
    const { data: c } = await supabase.from('customers').insert({ business_id: business.id, name: l.name, email: l.email, phone: l.phone, whatsapp: l.whatsapp, company: l.company, address: l.location, notes: l.message }).select('id').single();
    if (c) await supabase.from('leads').update({ customer_id: c.id }).eq('id', id);
    revalidatePath('/app/leads'); revalidatePath('/app/customers');
  }
  async function remove(f: FormData) {
    'use server';
    const { supabase } = await getCtx();
    await supabase.from('leads').delete().eq('id', String(f.get('id')));
    revalidatePath('/app/leads');
  }

  return (
    <>
      <div className="head"><h2>{LL}</h2><a className="btn ghost sm" href="/api/export?type=leads">Export CSV</a></div>
      {limited && <p className={full ? 'err' : 'muted'}>Free trial: {Math.min(used, limit)} of {limit} leads used. {full && 'You have reached the trial limit. '}{owner ? <Link href="/app/billing">Choose a plan</Link> : 'Ask the owner to choose a plan'} to remove the limit.</p>}
      {searchParams.err === 'limit' && <p className="err">Trial limit reached. Choose a plan to add more leads.</p>}
      {searchParams.err === 'file' && <p className="err">A file could not be uploaded. Use a PDF, image or Word file under 4 MB.</p>}
      {searchParams.err === 'fail' && <p className="err">Could not save that lead. Try again.</p>}

      {canWrite && !full && (
        <details className="card" open={all.length === 0}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>+ Add new</summary>
          <form action={addLead}>
            <LeadFields business={business} mode="dash" extra={<>
              <div><label htmlFor="source">Where did they find you?</label><select id="source" name="source">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></div>
              <div><label htmlFor="priority">Priority</label><select id="priority" name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
              <div><label htmlFor="value">Expected value (₦)</label><input id="value" name="value" type="number" min="0" defaultValue="0" /></div>
              <div><label htmlFor="follow_up_date">Follow up on</label><input id="follow_up_date" name="follow_up_date" type="date" /></div></>} />
            <p><button>Save lead</button></p>
          </form>
        </details>
      )}

      <form className="head" method="get">
        <input name="q" placeholder="Search name, phone, service…" defaultValue={searchParams.q || ''} style={{ maxWidth: 320 }} />
        {st && <input type="hidden" name="status" value={st} />}{mine && <input type="hidden" name="mine" value="1" />}
        <button className="ghost sm">Search</button>
      </form>
      <div className="tabs">
        <Link className={!st && !mine ? 'on' : ''} href="/app/leads">All ({all.length})</Link>
        <Link className={mine ? 'on' : ''} href="/app/leads?mine=1">Mine ({all.filter((l: any) => l.assigned_to === profile.id).length})</Link>
        {STATUSES.map((s) => <Link key={s} className={st === s ? 'on' : ''} href={`/app/leads?status=${s}`}>{s[0].toUpperCase() + s.slice(1)} ({all.filter((l: any) => l.status === s).length})</Link>)}
      </div>

      <div className="card">
        {leads.length === 0 ? <p className="muted">Nothing here yet.</p> : leads.map((l: any) => {
          const waiting = l.status === 'new' && !l.first_contacted_at ? now - new Date(l.created_at).getTime() : 0;
          const replied = l.first_contacted_at ? new Date(l.first_contacted_at).getTime() - new Date(l.created_at).getTime() : 0;
          const la = (acts ?? []).filter((a: any) => a.lead_id === l.id).slice(0, 3);
          return (
          <div className="item" key={l.id}>
            <div className="item-main">
              <div style={{ display: 'flex', alignItems: 'center' }}><span className="avatar">{String(l.name)[0]?.toUpperCase()}</span>
                <div><b>{l.name}</b> <span className={`pill s-${l.status}`}>{l.status}</span> {l.priority !== 'medium' && <span className={`pill p-${l.priority}`}>{l.priority}</span>}
                  <div className="muted small">{[l.company, l.service, l.location].filter(Boolean).join(' · ')}</div></div></div>
              <div className="muted small">{l.source} · {new Date(l.created_at).toLocaleDateString('en-NG')}{l.follow_up_date ? ` · follow up ${l.follow_up_date}` : ''}{Number(l.value) ? ` · ₦${Number(l.value).toLocaleString('en-NG')}` : ''}{l.assigned_to ? ` · 👤 ${nameOf(l.assigned_to)}` : ''}</div>
              {waiting > 3600000 && <div className="small err">⚠ Waiting {span(waiting)} with no reply</div>}
              {l.first_contacted_at && <div className="small ok">Replied after {span(replied)}</div>}
              {cfields.map((c) => { const v = l.custom?.[c.key]; if (!v) return null; const fl = c.type === 'file' ? parseFile(v) : null;
                return <div className="muted small" key={c.key}>{c.label}: {fl ? (files[fl.path] ? <a href={files[fl.path]} target="_blank">📎 {fl.name}</a> : fl.name) : v}</div>; })}
              {l.message && <p className="small">{l.message}</p>}
              {la.length > 0 && <div className="small muted" style={{ marginTop: 6 }}>{la.map((a: any) => <div key={a.id}>• {nameOf(a.user_id) || 'System'}: {a.note} ({new Date(a.created_at).toLocaleDateString('en-NG')})</div>)}</div>}
            </div>
            <div className="item-side">
              <div className="acts">
                {(l.whatsapp || l.phone) && <a className="btn wa sm" target="_blank" href={waLink(l.whatsapp || l.phone, `Hello ${l.name}, `)}>WhatsApp</a>}
                {l.phone && <a className="btn ghost sm" href={telLink(l.phone)}>Call</a>}
                {l.email && <a className="btn ghost sm" href={`mailto:${l.email}`}>Email</a>}
                {canWrite && <Link className="btn ghost sm" href={`/app/invoices/new?lead=${l.id}`}>Invoice</Link>}
                <TemplateMenu lead={l} business={business} templates={tpls ?? []} />
              </div>
              {canWrite && (<>
                <form action={contactOrNote} className="acts"><input type="hidden" name="id" value={l.id} />
                  <input name="note" placeholder="Note (optional)" style={{ width: 150 }} aria-label="Note" />
                  <button name="kind" value="contact" className="sm">Log contact</button><button name="kind" value="note" className="ghost sm">Add note</button></form>
                <div className="acts">
                  <form action={setStatus}><input type="hidden" name="id" value={l.id} />
                    <select name="status" defaultValue={l.status} aria-label={`Status for ${l.name}`}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select><button className="ghost sm">Update</button></form>
                  {owner && (team ?? []).length > 1 && <form action={assign}><input type="hidden" name="id" value={l.id} />
                    <select name="to" defaultValue={l.assigned_to || ''} aria-label="Assign to"><option value="">Unassigned</option>{(team ?? []).map((m: any) => <option key={m.id} value={m.id}>{nameOf(m.id)}</option>)}</select><button className="ghost sm">Assign</button></form>}
                </div>
                <div className="acts">
                  {l.status === 'won' && !l.customer_id && <form action={convert}><input type="hidden" name="id" value={l.id} /><button className="sm">Make customer</button></form>}
                  <form action={remove}><input type="hidden" name="id" value={l.id} /><button className="ghost sm">Delete</button></form></div>
              </>)}
            </div>
          </div>);
        })}
      </div>
    </>
  );
}
