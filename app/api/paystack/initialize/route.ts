import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { PLANS } from '@/lib/plans';
import { originOf } from '@/lib/util';

export async function POST(req: Request) {
  const origin = originOf(req.headers);
  const back = (msg: string) => NextResponse.redirect(`${origin}/app/billing?perr=${encodeURIComponent(msg)}`, 303);
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`, 303);
  const { data: profile } = await sb.from('profiles').select('business_id').eq('id', user.id).single();
  const key = String((await req.formData()).get('plan'));
  const plan = PLANS[key];
  if (!plan || !profile?.business_id) return back('Invalid plan.');
  if (!process.env.PAYSTACK_SECRET_KEY) return back('PAYSTACK_SECRET_KEY is not set on the server.');
  try {
    const r = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email, amount: plan.amountNaira * 100, currency: 'NGN', reference: `lf_${profile.business_id.slice(0, 8)}_${Date.now()}`,
        callback_url: `${origin}/app/billing`, metadata: { business_id: profile.business_id, plan: key, cancel_action: `${origin}/app/billing`, custom_fields: [{ display_name: 'Product', variable_name: 'product', value: `LeadFlow ${plan.label}` }, { display_name: 'Powered by', variable_name: 'powered_by', value: 'Bolgreen' }] },
      }),
    });
    const j = await r.json();
    if (!j.status) return back(j.message || 'Paystack refused the request.');
    return NextResponse.redirect(j.data.authorization_url, 303);
  } catch (e: any) { return back('Could not reach Paystack: ' + (e?.message || 'network error')); }
}
