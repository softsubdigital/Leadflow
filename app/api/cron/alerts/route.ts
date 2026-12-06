import { NextResponse } from 'next/server';
import { sendUnreplied } from '@/lib/alerts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Call this every hour from a free scheduler (for example cron-job.org) with the header
// Authorization: Bearer YOUR_CRON_SECRET
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json({ alerted: await sendUnreplied() });
}
