import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCtx, access } from '@/lib/session';
import { TIERS, MATRIX, tierOf, featuresOf, naira, type Tier } from '@/lib/plans';
import { fieldsOf } from '@/lib/forms';

export default async function PlanPage() {
  const { supabase, profile, business } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const tier = tierOf(business); const feat = featuresOf(business); const a = access(business);
  const { count: team } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('business_id', business.id);
  const order: Tier[] = ['starter', 'business', 'pro']; const col = order.indexOf(tier) + 1;
  return (
    <>
      <h2>Settings</h2>
      <div className="tabs"><Link href="/app/settings">Business &amp; look</Link><Link href="/app/settings/forms">Forms &amp; fields</Link><Link className="on" href="/app/settings/plan">Plan &amp; features</Link><Link href="/app/settings/templates">Templates</Link><Link href="/app/settings/festive">Festive</Link></div>
      <div className="card"><h3>You are on {TIERS[tier].label}</h3><p className="muted">{a.label}{business.subscription_status === 'trialing' ? ' · the free trial includes Business features' : ''}</p>
        <p className="small">Team members: <b>{team ?? 1} of {feat.users}</b> · Custom questions: <b>{fieldsOf(business).length} of {feat.questions > 20 ? 'unlimited' : feat.questions}</b></p>
        <Link className="btn" href="/app/billing">{tier === 'pro' && business.subscription_status === 'active' ? 'Manage plan' : 'Upgrade to unlock more'}</Link></div>
      <div className="card scroll"><table className="mx">
        <thead><tr><th>Feature</th>{order.map((k, i) => <th key={k} className={i + 1 === col ? 'cur' : ''}>{TIERS[k].label}<br /><span className="muted small">{naira(TIERS[k].monthly)}/mo</span></th>)}</tr></thead>
        <tbody>{MATRIX.map((r) => <tr key={r[0]}><td>{r[0]}</td>{[1, 2, 3].map((i) => <td key={i} className={i === col ? 'cur' : ''}>{r[i]}</td>)}</tr>)}</tbody>
      </table></div>
    </>
  );
}
