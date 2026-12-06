import { supabaseAdmin } from './supabase/admin';
import { PLANS, naira } from './plans';
import { sendEmail, ownerEmails, esc, appUrl } from './email';

// Used by both the Paystack webhook and the "return from Paystack" check, so payments
// activate even when the webhook cannot reach the app (for example on localhost).
type Result = { ok: boolean; reason?: string };

export async function processCharge(d: any): Promise<Result> {
  const plan = PLANS[d?.metadata?.plan]; const bid = d?.metadata?.business_id;
  if (!plan || !bid) return { ok: false, reason: 'This payment has no plan details attached. Start the payment again from Billing.' };
  if (d.status !== 'success') return { ok: false, reason: `Paystack reports this payment as "${d.status}".` };
  if (d.currency !== 'NGN' || d.amount !== plan.amountNaira * 100) return { ok: false, reason: 'The amount paid does not match the current plan price. If you changed prices in lib/plans.ts after paying, pay again at the new price.' };
  const db = supabaseAdmin();
  const { data: existing } = await db.from('payments').select('id').eq('reference', d.reference).maybeSingle();
  if (existing) return { ok: true, reason: 'already' };
  const { error } = await db.from('payments').insert({ business_id: bid, reference: d.reference, amount_kobo: d.amount, plan: d.metadata.plan });
  if (error) return { ok: false, reason: 'Could not record the payment: ' + error.message };
  const { data: b } = await db.from('businesses').select('current_period_end').eq('id', bid).single();
  const base = b?.current_period_end && new Date(b.current_period_end) > new Date() ? new Date(b.current_period_end) : new Date();
  base.setDate(base.getDate() + plan.days);
  const { error: upErr } = await db.from('businesses').update({ subscription_status: 'active', plan: d.metadata.plan, current_period_end: base.toISOString(), reminder_key: null }).eq('id', bid);
  if (upErr) { await db.from('payments').delete().eq('reference', d.reference); return { ok: false, reason: 'Could not activate the plan: ' + upErr.message }; }
  if (d.authorization?.reusable && d.authorization.authorization_code && d.customer?.email)
    await db.from('billing_secrets').upsert({ business_id: bid, auth_code: d.authorization.authorization_code, auth_email: d.customer.email });
  await sendEmail(await ownerEmails(bid), 'Payment received: LeadFlow',
    `<p>Thanks! We received ${esc(naira(d.amount / 100))} for your ${esc(plan.label)} plan.</p><p>Your plan now runs until ${esc(base.toLocaleDateString('en-NG'))}.</p><p><a href="${appUrl()}/app/billing">View billing</a></p>`);
  return { ok: true };
}

export async function verifyAndActivate(reference: string, businessId: string): Promise<Result> {
  try {
    if (!process.env.PAYSTACK_SECRET_KEY) return { ok: false, reason: 'PAYSTACK_SECRET_KEY is not set on the server.' };
    const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } });
    const j = await r.json();
    if (!j.status) return { ok: false, reason: 'Paystack says: ' + (j.message || 'could not find that payment') + '. Check that the secret key matches test or live mode.' };
    if (j.data?.metadata?.business_id !== businessId) return { ok: false, reason: 'This payment belongs to a different account.' };
    return await processCharge(j.data);
  } catch (e: any) { return { ok: false, reason: 'Could not reach Paystack: ' + (e?.message || 'network error') }; }
}
