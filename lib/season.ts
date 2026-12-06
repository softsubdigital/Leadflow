import { unstable_noStore as noStore } from 'next/cache';
import { supabaseAdmin } from './supabase/admin';
import { validColor } from './theme';

export type FestiveCfg = { effect: string; emoji?: string; greeting?: string; color?: string };
export const EFFECTS: [string, string][] = [['snow', 'Falling snow'], ['confetti', 'Confetti'], ['emoji', 'Falling emoji'], ['lights', 'String lights'], ['sparkle', 'Twinkling stars'], ['none', 'Greeting bar only']];

const pick = (s: any): FestiveCfg => ({ effect: s.effect, emoji: s.emoji || '✨', greeting: s.greeting, color: s.color || '#c0392b' });

// The festive season running today (Lagos time), if any
export async function currentSeason() {
  noStore();
  try {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
    const { data } = await supabaseAdmin().from('seasons').select('*').eq('active', true).lte('start_date', today).gte('end_date', today).order('start_date', { ascending: false }).limit(1);
    return data?.[0] ?? null;
  } catch { return null; }
}

// What to show on a page: the login and home pages follow the platform season; dashboards and public forms follow the business choice
export async function resolveFestive(scope: 'login' | 'app' | 'public', business?: any): Promise<FestiveCfg | null> {
  if (scope === 'login') { const s = await currentSeason(); return s && s.show_login ? pick(s) : null; }
  const f = business?.festive || {}; const mode = f.mode || 'auto';
  if (mode === 'off') return null;
  if (scope === 'public' && !f.public) return null;
  if (mode === 'own') return f.effect ? { effect: f.effect, emoji: f.emoji || '✨', greeting: f.greeting || undefined, color: validColor(f.color || '#c0392b') } : null;
  const s = await currentSeason();
  return s && (scope === 'public' || s.show_dashboard) ? pick(s) : null;
}
