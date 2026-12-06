import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCtx } from '@/lib/session';
import { PLANS, naira } from '@/lib/plans';
import PrintButton from '@/components/PrintButton';

export default async function Receipt({ params }: { params: { ref: string } }) {
  const { supabase, profile, business, user } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const { data: p } = await supabase.from('payments').select('*').eq('reference', decodeURIComponent(params.ref)).maybeSingle();
  if (!p) notFound();
  const plan = PLANS[p.plan];
  return (
    <>
      <p className="small noprint"><Link href="/app/billing">← Back to billing</Link></p>
      <div className="card receipt">
        <div className="rhead"><div><div className="rlogo">LeadFlow</div><div className="muted small">Powered by Bolgreen · Bolgreen Ventures</div></div>
          <div style={{ textAlign: 'right' }}><b>PAYMENT RECEIPT</b><div className="ok"><b>✔ PAID</b></div></div></div>
        <table className="sum"><tbody>
          <tr><td>Receipt for</td><td>{business.name}</td></tr>
          <tr><td>Email</td><td>{user.email}</td></tr>
          <tr><td>Date</td><td>{new Date(p.paid_at).toLocaleString('en-NG', { dateStyle: 'long', timeStyle: 'short' })}</td></tr>
          <tr><td>Plan</td><td>{plan ? plan.label : p.plan}</td></tr>
          <tr><td>Payment reference</td><td style={{ wordBreak: 'break-all' }}>{p.reference}</td></tr>
          <tr><td>Paid with</td><td>Paystack</td></tr>
          <tr className="tot"><td>Amount paid</td><td>{naira(p.amount_kobo / 100)}</td></tr>
        </tbody></table>
        <p className="muted small">Thank you for choosing LeadFlow. Keep this receipt for your records.</p>
      </div>
      <PrintButton />
    </>
  );
}
