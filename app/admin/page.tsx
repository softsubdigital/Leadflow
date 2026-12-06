import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { naira, PLANS } from '@/lib/plans';

export const dynamic = 'force-dynamic';

async function requireSuper() {
  const { profile } = await getCtx();
  if (profile.role !== 'super_admin') redirect('/app');
}

export default async function Admin() {
  await requireSuper();
  const db = supabaseAdmin();
  const { data: businesses } = await db.from('businesses').select('*').order('created_at', { ascending: false });
  const { data: payments } = await db.from('payments').select('amount_kobo');
  const { data: leadRows } = await db.from('leads').select('business_id');
  const { data: setting } = await db.from('platform_settings').select('value').eq('key', 'trial_lead_limit').maybeSingle();
  const { data: adsOn } = await db.from('platform_settings').select('value').eq('key', 'ads_on').maybeSingle();
  const { data: ads } = await db.from('ads').select('*').order('created_at', { ascending: false });
  const counts: Record<string, number> = {};
  (leadRows ?? []).forEach((l: any) => { counts[l.business_id] = (counts[l.business_id] || 0) + 1; });
  const revenue = (payments ?? []).reduce((n: number, p: any) => n + Number(p.amount_kobo), 0) / 100;
  const paying = (businesses ?? []).filter((b: any) => b.subscription_status === 'active').length;

  async function toggle(f: FormData) {
    'use server';
    await requireSuper();
    const id = String(f.get('id')); const status = String(f.get('status')) === 'active' ? 'suspended' : 'active';
    await supabaseAdmin().from('businesses').update({ status }).eq('id', id);
    revalidatePath('/admin');
  }
  async function grant(f: FormData) {
    'use server';
    await requireSuper();
    const id = String(f.get('id'));
    const db = supabaseAdmin();
    const { data: b } = await db.from('businesses').select('current_period_end').eq('id', id).single();
    const base = b?.current_period_end && new Date(b.current_period_end) > new Date() ? new Date(b.current_period_end) : new Date();
    base.setDate(base.getDate() + 30);
    await db.from('businesses').update({ subscription_status: 'active', plan: PLANS[String(f.get('plan'))] ? String(f.get('plan')) : 'trial', current_period_end: base.toISOString() }).eq('id', id);
    revalidatePath('/admin');
  }

  async function setLimit(f: FormData) {
    'use server';
    await requireSuper();
    const n = Math.floor(Number(f.get('limit')));
    if (!Number.isFinite(n) || n < 0 || n > 100000) return;
    await supabaseAdmin().from('platform_settings').upsert({ key: 'trial_lead_limit', value: String(n) });
    revalidatePath('/admin');
  }

  async function addAd(f: FormData) {
    'use server';
    await requireSuper();
    const link = String(f.get('link') || '').trim(); const title = String(f.get('title') || '').trim().slice(0, 80);
    if (!/^https?:\/\//i.test(link) || !title) return;
    await supabaseAdmin().from('ads').insert({ title, body: String(f.get('body') || '').trim().slice(0, 160) || null, link_url: link });
    revalidatePath('/admin');
  }
  async function toggleAd(f: FormData) {
    'use server';
    await requireSuper();
    await supabaseAdmin().from('ads').update({ active: String(f.get('active')) !== 'true' }).eq('id', String(f.get('id')));
    revalidatePath('/admin');
  }
  async function deleteAd(f: FormData) {
    'use server';
    await requireSuper();
    await supabaseAdmin().from('ads').delete().eq('id', String(f.get('id')));
    revalidatePath('/admin');
  }
  async function setAdsOn(f: FormData) {
    'use server';
    await requireSuper();
    await supabaseAdmin().from('platform_settings').upsert({ key: 'ads_on', value: f.get('on') === 'on' ? '1' : '0' });
    revalidatePath('/admin');
  }

  return (
    <>
      <nav className="nav"><b>LeadFlow Super Admin</b><Link href="/admin/seasons">Festive seasons</Link>
        <form action="/api/signout" method="post"><button className="ghost">Sign out</button></form></nav>
      <main className="wrap">
        <div className="grid" style={{ marginBottom: '1rem' }}>
          <div className="card stat"><b>{(businesses ?? []).length}</b><span>Businesses</span></div>
          <div className="card stat"><b>{paying}</b><span>Paying</span></div>
          <div className="card stat"><b>{naira(revenue)}</b><span>Total revenue</span></div>
        </div>
        <div className="card"><h3>Partner banners</h3>
          <p className="muted small">A small labelled banner shown only to paying Starter businesses (Business and Pro never see it). Never shown on public enquiry forms or during the trial. Use it for partners you trust.</p>
          <form action={setAdsOn} style={{ display: 'flex', gap: '.6rem', alignItems: 'center', marginBottom: '.8rem' }}><label className="chk" style={{ margin: 0 }}><input type="checkbox" name="on" defaultChecked={adsOn?.value === '1'} /> Show banners</label><button className="ghost sm">Save</button></form>
          <form action={addAd}><div className="row"><div><label htmlFor="ad_t">Headline</label><input id="ad_t" name="title" required /></div><div><label htmlFor="ad_b">Short text</label><input id="ad_b" name="body" /></div><div><label htmlFor="ad_l">Link (https://…)</label><input id="ad_l" name="link" required /></div></div><p><button>Add banner</button></p></form>
          {(ads ?? []).map((a: any) => (
            <div className="item" key={a.id}><div className="item-main"><b>{a.title}</b> <span className="muted small">{a.body} · {a.clicks} clicks · {a.active ? 'on' : 'off'}</span></div>
              <div className="acts"><form action={toggleAd}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="active" value={String(a.active)} /><button className="ghost sm">{a.active ? 'Turn off' : 'Turn on'}</button></form>
                <form action={deleteAd}><input type="hidden" name="id" value={a.id} /><button className="ghost sm">Delete</button></form></div></div>))}
        </div>
        <form action={setLimit} className="card">
          <h3>Free trial settings</h3>
          <label htmlFor="limit">Leads allowed during the free trial (0 means no limit)</label>
          <div style={{ display: 'flex', gap: '.5rem', maxWidth: 320 }}>
            <input id="limit" name="limit" type="number" min="0" defaultValue={setting?.value ?? '10'} /><button>Save</button>
          </div>
        </form>
        <div className="card scroll">
          <table>
            <thead><tr><th>Business</th><th>Status</th><th>Subscription</th><th>Ends</th><th>Leads</th><th></th></tr></thead>
            <tbody>{(businesses ?? []).map((b: any) => (
              <tr key={b.id}>
                <td>{b.name}</td><td><span className="pill">{b.status}</span></td><td>{b.subscription_status} ({b.plan})</td>
                <td>{new Date(b.subscription_status === 'trialing' ? b.trial_ends_at : b.current_period_end ?? b.trial_ends_at).toLocaleDateString('en-NG')}</td>
                <td>{counts[b.id] || 0}</td>
                <td style={{ display: 'flex', gap: '.4rem' }}>
                  <form action={toggle}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={b.status} />
                    <button className={b.status === 'active' ? 'danger' : ''}>{b.status === 'active' ? 'Suspend' : 'Reactivate'}</button></form>
                  <form action={grant}><input type="hidden" name="id" value={b.id} /><select name="plan" defaultValue={PLANS[b.plan] ? b.plan : 'business_monthly'} aria-label="Plan">{Object.entries(PLANS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select><button className="ghost">Add 30 days</button></form>
                </td>
              </tr>))}</tbody>
          </table>
        </div>
      </main>
    </>
  );
}
