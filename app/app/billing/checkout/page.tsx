import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCtx } from '@/lib/session';
import { PLANS, TIERS, naira } from '@/lib/plans';

export default async function Checkout({ searchParams }: { searchParams: { plan?: string } }) {
  const { profile, business, user } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const plan = PLANS[String(searchParams.plan)];
  if (!plan) redirect('/app/billing');
  const t = TIERS[plan.tier]; const yearly = plan.days === 365;
  return (
    <>
      <p className="small"><Link href="/app/billing">← Back to plans</Link></p>
      <h2>Review your order</h2>
      <div className="co">
        <div className="card">
          <h3>{t.label} plan, {yearly ? 'yearly' : 'monthly'}</h3>
          <ul className="ticks">{t.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          <table className="sum"><tbody>
            <tr><td>Plan</td><td>{plan.label}</td></tr>
            <tr><td>Period</td><td>{yearly ? '12 months' : '30 days'}</td></tr>
            <tr><td>Account</td><td>{business.name}</td></tr>
            <tr><td>Receipt sent to</td><td>{user.email}</td></tr>
            <tr className="tot"><td>Total today</td><td>{naira(plan.amountNaira)}</td></tr>
          </tbody></table>
          <p className="muted small">Your plan starts straight away. If you still have time left, the new period is added after it.</p>
        </div>
        <div className="card paynote">
          <h3>🔒 Pay securely</h3>
          <form action="/api/paystack/initialize" method="post"><input type="hidden" name="plan" value={searchParams.plan} />
            <button style={{ width: '100%', padding: '.9rem' }}>Pay {naira(plan.amountNaira)} with Paystack</button></form>
          <ul className="ticks small">
            <li>You pay on Paystack’s secure page. We never see or store your card details.</li>
            <li>Choose card, bank transfer or another option Paystack shows you.</li>
            <li>Paystack may show <b>Bolgreen Ventures</b>. That is the company behind LeadFlow, so you are in the right place.</li>
            <li>You return here automatically, and your receipt is ready to view and print.</li>
          </ul>
        </div>
      </div>
    </>
  );
}
