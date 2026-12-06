import Link from 'next/link';
import { getCtx } from '@/lib/session';
import { waLink } from '@/lib/util';
import { moneyStats } from '@/lib/money';

export default async function Overview() {
  const { supabase, business } = await getCtx();
  const { data: leads } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
  const { count: customers } = await supabase.from('customers').select('id', { count: 'exact', head: true });
  const L = leads ?? []; const LL = business.lead_label || 'Leads'; const CL = business.customer_label || 'Customers';
  const by = (s: string) => L.filter((l: any) => l.status === s).length;
  const wonValue = L.filter((l: any) => l.status === 'won').reduce((n: number, l: any) => n + Number(l.value), 0);
  const today = new Date().toISOString().slice(0, 10);
  const due = L.filter((l: any) => l.follow_up_date && l.follow_up_date <= today && !['won', 'lost'].includes(l.status));
  const m = moneyStats(L);
  const c = (v: string) => ({ ['--c' as any]: v });

  const sections: Record<string, React.ReactNode> = {
    money: (
      <div className="card money"><div className="small">Money on the table</div><div className="amt">₦{m.openValue.toLocaleString('en-NG')}</div>
        <p>{m.openCount} open {LL.toLowerCase()} · {m.never} never contacted · {m.due} follow-ups due</p>
        <Link className="btn sm" href="/app/queue">Open today’s follow-up queue</Link></div>),
    stats: (
      <div className="grid">
        <div className="card stat" style={c('#1558b0')}><b>{by('new')}</b><span>New {LL.toLowerCase()}</span></div>
        <div className="card stat" style={c('#8a5a00')}><b>{by('contacted')}</b><span>Contacted</span></div>
        <div className="card stat" style={c('#5b2fb0')}><b>{by('qualified')}</b><span>Qualified</span></div>
        <div className="card stat" style={c('#0d6b3f')}><b>{by('won')}</b><span>Won</span></div>
        <div className="card stat"><b>{customers ?? 0}</b><span>{CL}</span></div>
        <div className="card stat" style={c('#f5a524')}><b>₦{wonValue.toLocaleString('en-NG')}</b><span>Won value</span></div>
      </div>),
    followups: due.length === 0 ? null : (
      <div className="card"><h3>⏰ Follow up today ({due.length})</h3>
        {due.slice(0, 6).map((l: any) => (
          <div className="item" key={l.id}><div className="item-main"><b>{l.name}</b> <span className="muted small">{l.service || ''} · due {l.follow_up_date}</span></div>
            <div className="acts">{(l.whatsapp || l.phone) && <a className="btn wa sm" href={waLink(l.whatsapp || l.phone, `Hello ${l.name}, `)} target="_blank">WhatsApp</a>}</div></div>))}
        <p><Link href="/app/leads">See all {LL.toLowerCase()}</Link></p></div>),
    share: (
      <div className="card"><h3>Collect more {LL.toLowerCase()}</h3>
        <p className="muted">Share your enquiry form on WhatsApp, Facebook, Instagram and more. Each one is tracked so you see where {LL.toLowerCase()} come from.</p>
        <p><Link className="btn sm" href="/app/share">Open share links</Link></p></div>),
    recent: (
      <div className="card"><h3>Latest {LL.toLowerCase()}</h3>
        {L.length === 0 ? <p className="muted">Nothing yet. Share your enquiry form or add one under {LL}.</p> :
          L.slice(0, 5).map((l: any) => <div className="item" key={l.id}><div className="item-main"><b>{l.name}</b> <span className="muted small">{l.service || l.source}</span></div><span className={`pill s-${l.status}`}>{l.status}</span></div>)}
      </div>),
  };
  const layout: Record<string, number> = { money: 1, stats: 2, followups: 3, share: 4, recent: 5, ...(business.dashboard_layout || {}) };
  const order = Object.entries(layout).filter(([k, v]) => Number(v) > 0 && sections[k]).sort((a, b) => Number(a[1]) - Number(b[1])).map(([k]) => k);
  return (<><h2>Welcome back 👋</h2>{order.map((k) => <div key={k}>{sections[k]}</div>)}</>);
}
