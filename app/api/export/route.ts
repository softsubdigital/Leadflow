import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

const COLS: Record<string, string[]> = {
  leads: ['name', 'phone', 'whatsapp', 'email', 'company', 'location', 'service', 'source', 'status', 'priority', 'value', 'follow_up_date', 'message', 'custom', 'created_at'],
  customers: ['name', 'company', 'phone', 'whatsapp', 'email', 'address', 'city', 'tags', 'birthday', 'notes', 'created_at'],
};

export async function GET(req: Request) {
  const type = new URL(req.url).searchParams.get('type') === 'customers' ? 'customers' : 'leads';
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.redirect(new URL('/login', req.url));
  const { data } = await sb.from(type).select('*').order('created_at', { ascending: false });
  const cell = (v: any) => `"${String(typeof v === 'object' && v ? JSON.stringify(v) : v ?? '').replace(/"/g, '""')}"`;
  const csv = [COLS[type].join(','), ...(data ?? []).map((r: any) => COLS[type].map((c) => cell(r[c])).join(','))].join('\n');
  return new NextResponse('\ufeff' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${type}.csv"` } });
}
