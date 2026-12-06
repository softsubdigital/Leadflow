import Link from 'next/link';
import { TIERS, naira, type Tier } from '@/lib/plans';
import Festive from '@/components/Festive';

const FEATURES = [
  ['💰', 'Money on the table', 'See how much is sitting in open leads, and who to message today to win it.'],
  ['⏰', 'Daily follow-up list', 'One list each morning, with a WhatsApp message already written for each person.'],
  ['📥', 'Your own enquiry form', 'Share one link. Every enquiry lands in your dashboard, and you get an email.'],
  ['💬', 'WhatsApp in one tap', 'Message or call any lead or customer straight from their card.'],
  ['📊', 'Track every lead', 'New, contacted, qualified, won or lost, with follow-up dates so nobody is forgotten.'],
  ['👥', 'Customer records', 'Keep contacts, addresses, tags and notes together. Turn won leads into customers.'],
  ['🧑‍🤝‍🧑', 'Team access', 'Invite staff to work with you while billing stays private to the owner.'],
  ['🔒', 'Private to your business', 'Your customers and leads are yours alone. Export to CSV any time.'],
];

export default function Home() {
  return (
    <>
      <Festive scope="login" />
      <div className="land">
        <div className="top">
          <span className="logo">LeadFlow</span>
          <Link className="btn outline sm" href="/login">Sign in</Link>
        </div>
        <section className="hero">
          <h1>Turn every enquiry into an opportunity.</h1>
          <p>The simple CRM for shops, farms, schools, agencies and any business that lives on enquiries.</p>
          <div className="actions">
            <Link className="btn light" href="/register">Start your free trial</Link>
            <Link className="btn outline" href="/login">Sign in</Link>
          </div>
          <p className="note">30 days free. No card needed.</p>
        </section>
      </div>
      <section className="section">
        <h2>Everything you need to win more customers</h2>
        <div className="feat">{FEATURES.map(([i, t, d]) => <div className="card" key={t}><div className="ico">{i}</div><h3>{t}</h3><p className="muted">{d}</p></div>)}</div>
      </section>
      <section className="section">
        <h2>Simple pricing</h2><p className="muted">Start free for 30 days. Pay only when you are ready.</p>
        <div className="tiers">{(Object.keys(TIERS) as Tier[]).map((k) => { const t = TIERS[k]; return (
          <div className={`card tier${k === 'business' ? ' pop' : ''}`} key={k}>{k === 'business' && <span className="pop-badge">Most popular</span>}
            <h3>{t.label}</h3><div className="amt">{naira(t.monthly)}<span className="muted small"> /month</span></div>
            <p className="muted small" style={{ margin: 0 }}>or {naira(t.annual)} a year (2 months free)</p>
            <ul className="ticks">{t.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
            <Link className="btn" href="/register">Start free trial</Link></div>); })}</div>
        <p className="muted small">Payments are processed securely by Paystack. On the payment page you may see “Bolgreen Ventures”, the company behind LeadFlow.</p>
      </section>
    </>
  );
}
