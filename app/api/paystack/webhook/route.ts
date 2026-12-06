import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { processCharge } from '@/lib/billing';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get('x-paystack-signature') || '';
  const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY!).update(raw).digest('hex');
  if (hash !== sig) return NextResponse.json({ error: 'bad signature' }, { status: 401 });
  const event = JSON.parse(raw);
  if (event.event === 'charge.success') await processCharge(event.data);
  return NextResponse.json({ ok: true });
}
