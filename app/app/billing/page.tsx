import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx, access } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { verifyAndActivate } from '@/lib/billing';
import { TIERS, tierOf, naira, type Tier } from '@/lib/plans';

export default async function Billing({ searchParams }: { searchParams: { paid?: string; reference?: string; perr?: string } }) {
  const first = await getCtx();
  if (first.profile.role !== 'owner') redirect('/app');
  const result = searchParams.reference ? await verifyAndActivate(searchParams.reference.trim(), first.business.id) : null;
  const { supabase, business } = await getCtx();
  const a = access(business); const tier = tierOf(business); const paid = business.subscription_status === 'active';
  const { data: payments } = await supabase.from('payments').select('*').order('paid_at', { ascending: false });
  const { data: card } = await supabaseAdmin().from('billing_secrets').select('business_id').eq('business_id', business.id).maybeSingle();

  async function toggleRenew() {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    await supabaseAdmin().from('businesses').update({ auto_renew: !business.auto_renew }).eq('id', business.id);
    revalidatePath('/app/billing');
  }

  return (
    <>
      <h2>Plan and billing</h2>
      {searchParams.perr && <p className="err">Could not start the payment: {searchParams.perr}</p>}
      {result && (result.ok ? <div className="card okcard"><h3 className="ok">✔ Payment confirmed</h3><p style={{ margin: 0 }}>Your plan is active. Thank you!{searchParams.reference ? <> <Link href={`/app/billing/receipt/${encodeURIComponent(searchParams.reference.trim())}`}>View your receipt</Link></> : null}</p></div> : <p className="err">We could not confirm this payment. {result.reason}</p>)}
      <div className="card"><h3>Your plan</h3>
        <p><b>{TIERS[tier].label}</b>{!paid && business.subscription_status === 'trialing' ? ' (your free trial includes Business features)' : ''} · {a.label}</p>
        {paid && (
          <form action={toggleRenew}>
            <p className="muted small">{card ? (business.auto_renew ? 'Your card on file is charged automatically when the period ends.' : 'Auto-renew is off. You will get a reminder before your plan ends.') : 'No card on file yet. Pay by card below to enable auto-renew.'}</p>
            {card && <button className="ghost sm">{business.auto_renew ? 'Turn off auto-renew' : 'Turn on auto-renew'}</button>}
          </form>)}
      </div>
      <div className="card paynote"><h3>🔒 Secure payment</h3><p className="small" style={{ margin: 0 }}>Payments are processed by Paystack. On the Paystack page you may see <b>Bolgreen Ventures</b>. That is the company behind LeadFlow, so you are in the right place. Changing plan? It starts immediately and the time you paid for is added to what you have left.</p></div>

      <div className="tiers">
        {(Object.keys(TIERS) as Tier[]).map((k) => { const t = TIERS[k]; const current = paid && tier === k; return (
          <div className={`card tier${k === 'business' ? ' pop' : ''}`} key={k}>
            {k === 'business' && <span className="pop-badge">Most popular</span>}
            <h3>{t.label}{current ? ' ✔ current' : ''}</h3>
            <div className="amt">{naira(t.monthly)}<span className="muted small"> /month</span></div>
            <ul className="ticks">{t.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
            <Link className="btn" style={{ width: '100%' }} href={`/app/billing/checkout?plan=${k}_monthly`}>{current ? 'Renew' : 'Choose'} {t.label}: {naira(t.monthly)}</Link>
            <Link className="btn ghost" style={{ width: '100%', marginTop: '.5rem' }} href={`/app/billing/checkout?plan=${k}_annual`}>Yearly {naira(t.annual)} (2 months free)</Link>
          </div>); })}
      </div>

      <form method="get" className="card"><h3>Paid but your status did not change?</h3>
        <p className="muted small">Paste the Paystack reference (from your Paystack email or dashboard) and we will check it.</p>
        <div style={{ display: 'flex', gap: '.5rem', maxWidth: 460 }}><input name="reference" placeholder="Paystack reference" required /><button>Check</button></div></form>
      <div className="card scroll"><h3>Payment history</h3>
        {(payments ?? []).length === 0 ? <p className="muted">No payments yet.</p> :
          <table><tbody>{(payments ?? []).map((p: any) => <tr key={p.id}><td>{new Date(p.paid_at).toLocaleDateString('en-NG')}</td><td>{p.plan}</td><td>{naira(p.amount_kobo / 100)}</td><td><Link href={`/app/billing/receipt/${encodeURIComponent(p.reference)}`}>Receipt</Link></td></tr>)}</tbody></table>}
      </div>
    </>
  );
}
