import { redirect } from 'next/navigation';
import { supabaseServer } from './supabase/server';

export async function getCtx() {
  const supabase = supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) redirect('/login');
  let business: any = null;
  if (profile.business_id) {
    const { data } = await supabase.from('businesses').select('*').eq('id', profile.business_id).single();
    business = data;
  }
  return { supabase, user, profile, business };
}

export function access(b: any) {
  if (!b) return { canWrite: false, daysLeft: 0, label: 'No workspace' };
  if (b.status === 'suspended') return { canWrite: false, daysLeft: 0, label: 'Suspended' };
  const end = b.subscription_status === 'trialing' ? b.trial_ends_at : b.current_period_end;
  const daysLeft = end ? Math.ceil((new Date(end).getTime() - Date.now()) / 86400000) : 0;
  const canWrite = daysLeft > 0 && b.subscription_status !== 'expired';
  const label = canWrite ? (b.subscription_status === 'trialing' ? `Trial: ${daysLeft} days left` : `Active: renews in ${daysLeft} days`) : 'Expired';
  return { canWrite, daysLeft, label };
}
