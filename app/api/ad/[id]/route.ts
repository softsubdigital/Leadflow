import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const home = new URL('/', req.url);
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return NextResponse.redirect(home);
  const db = supabaseAdmin();
  const { data: ad } = await db.from('ads').select('link_url,clicks').eq('id', params.id).single();
  if (!ad || !/^https?:\/\//i.test(ad.link_url)) return NextResponse.redirect(home);
  await db.from('ads').update({ clicks: (ad.clicks || 0) + 1 }).eq('id', params.id);
  return NextResponse.redirect(ad.link_url);
}
