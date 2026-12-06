import { supabaseAdmin } from '@/lib/supabase/admin';
import { tierOf } from '@/lib/plans';

// Labelled partner banner. Only paying Starter businesses see it, and only when you switch it on in /admin.
export default async function AdBanner({ business }: { business: any }) {
  if (business?.subscription_status !== 'active' || tierOf(business) !== 'starter') return null;
  const db = supabaseAdmin();
  const { data: on } = await db.from('platform_settings').select('value').eq('key', 'ads_on').maybeSingle();
  if (on?.value !== '1') return null;
  const { data: ads } = await db.from('ads').select('id,title,body,label').eq('active', true);
  if (!ads?.length) return null;
  const ad = ads[Math.floor(Date.now() / 3600000) % ads.length];
  return <a className="ad" href={`/api/ad/${ad.id}`} target="_blank" rel="noopener sponsored"><span className="pill">{ad.label}</span> <b>{ad.title}</b> {ad.body}</a>;
}
