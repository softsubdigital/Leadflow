import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { PLANS, naira } from '@/lib/plans';
import { sendEmail, ownerEmails, appUrl } from '@/lib/email';
import { sendDigest } from '@/lib/alerts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Runs once a day (see vercel.json). Auto-renews, sends reminders, marks expired businesses.
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const db = supabaseAdmin(); const now = new Date();
  const out = { charged: 0, failed: 0, reminded: 0, expired: 0 };
  const link = `<p><a href="${appUrl()}/app/billing">Open billing</a></p>`;
  const { data: list } = await db.from('businesses').select('*').eq('status', 'active').in('subscription_status', ['trialing', 'active']);

  for (const b of list ?? []) {
    const trialing = b.subscription_status === 'trialing';
    const end = new Date(trialing ? b.trial_ends_at : b.current_period_end ?? 0);
    const days = (end.getTime() - now.getTime()) / 86400000;
    const key = (k: string) => `${k}:${end.toISOString().slice(0, 10)}`;
    const mark = (k: string) => db.from('businesses').update({ reminder_key: key(k) }).eq('id', b.id);

    if (trialing) {
      if (days < 0) {
        await db.from('businesses').update({ subscription_status: 'expired', reminder_key: key('expired') }).eq('id', b.id);
        await sendEmail(await ownerEmails(b.id), 'Your LeadFlow trial has ended', `<p>Your free trial has ended. Your data is safe. Choose a plan to keep adding leads and customers.</p>${link}`);
        out.expired++;
      } else if (days <= 3 && b.reminder_key !== key('trial')) {
        await mark('trial');
        await sendEmail(await ownerEmails(b.id), `Your LeadFlow trial ends in ${Math.ceil(days)} day(s)`, `<p>Choose a plan before your trial ends so you do not lose the ability to add leads.</p>${link}`);
        out.reminded++;
      }
      continue;
    }

    const plan = PLANS[b.plan];
    const { data: sec } = await db.from('billing_secrets').select('*').eq('business_id', b.id).maybeSingle();
    const canAuto = !!(b.auto_renew && sec && plan);

    if (days < -3) {
      await db.from('businesses').update({ subscription_status: 'expired', reminder_key: key('expired') }).eq('id', b.id);
      await sendEmail(await ownerEmails(b.id), 'Your LeadFlow plan has expired', `<p>We could not renew your plan. Renew now to keep adding leads and customers.</p>${link}`);
      out.expired++;
    } else if (canAuto && days <= 1) {
      const ref = `lf_renew_${b.id.slice(0, 8)}_${now.toISOString().slice(0, 10).replace(/-/g, '')}`;
      const r = await fetch('https://api.paystack.co/transaction/charge_authorization', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorization_code: sec.auth_code, email: sec.auth_email, amount: plan.amountNaira * 100, currency: 'NGN', reference: ref, metadata: { business_id: b.id, plan: b.plan } }),
      });
      const j = await r.json().catch(() => ({}));
      if (j?.status && j.data?.status === 'success') out.charged++; // the webhook extends the plan and sends the receipt
      else {
        out.failed++;
        await sendEmail(await ownerEmails(b.id), 'We could not renew your LeadFlow plan', `<p>Charging your card for ${naira(plan.amountNaira)} failed. Please pay manually to keep your plan active.</p>${link}`);
      }
    } else if (!canAuto && days <= 3 && b.reminder_key !== key('renew')) {
      await mark('renew');
      await sendEmail(await ownerEmails(b.id), `Your LeadFlow plan ends in ${Math.max(1, Math.ceil(days))} day(s)`, `<p>Renew now so your team keeps access to add and edit leads and customers.</p>${link}`);
      out.reminded++;
    }
  }
  await sendDigest();
  return NextResponse.json(out);
}
