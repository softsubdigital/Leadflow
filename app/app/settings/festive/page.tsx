import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { validColor } from '@/lib/theme';
import { EFFECTS, currentSeason } from '@/lib/season';

export default async function FestiveSettings({ searchParams }: { searchParams: { saved?: string; err?: string; why?: string } }) {
  const { profile, business } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const f = business.festive || {}; const season = await currentSeason();

  async function save(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const mode = ['auto', 'own', 'off'].includes(String(f.get('mode'))) ? String(f.get('mode')) : 'auto';
    const effect = EFFECTS.some(([k]) => k === String(f.get('effect'))) ? String(f.get('effect')) : 'snow';
    const festive = { mode, effect, emoji: String(f.get('emoji') || '').trim().slice(0, 8) || '✨', greeting: String(f.get('greeting') || '').trim().slice(0, 120), color: validColor(String(f.get('color'))), public: f.get('public') === 'on' };
    const { error } = await supabaseAdmin().from('businesses').update({ festive }).eq('id', business.id);
    if (error) redirect(`/app/settings/festive?err=save&why=${encodeURIComponent(error.message.slice(0, 120))}`);
    revalidatePath('/app', 'layout');
    redirect('/app/settings/festive?saved=1');
  }

  return (
    <>
      <h2>Settings</h2>
      <div className="tabs"><Link href="/app/settings">Business &amp; look</Link><Link href="/app/settings/forms">Forms &amp; fields</Link><Link href="/app/settings/plan">Plan &amp; features</Link><Link href="/app/settings/templates">Templates</Link><Link className="on" href="/app/settings/festive">Festive</Link></div>
      {searchParams.saved && <p className="ok">Saved. Your dashboard now uses this choice.</p>}
      {searchParams.err === 'save' && <p className="err">Could not save: {searchParams.why}. Run the latest SQL file (upgrade9.sql) in Supabase, then try again.</p>}
      <form action={save} className="card">
        <h3>Festive effects</h3>
        <p className="muted small">{season ? <>LeadFlow’s festive theme right now: <b>{season.name}</b>, until {season.end_date}.</> : 'LeadFlow has no festive theme running today.'}</p>
        <label className="chk"><input type="radio" name="mode" value="auto" defaultChecked={(f.mode || 'auto') === 'auto'} /> Follow LeadFlow’s festive theme (recommended). It changes by itself for each season.</label>
        <label className="chk"><input type="radio" name="mode" value="own" defaultChecked={f.mode === 'own'} /> Use my own effect and greeting, shown all year until I change it.</label>
        <label className="chk"><input type="radio" name="mode" value="off" defaultChecked={f.mode === 'off'} /> No effects on my dashboard.</label>
        <p className="sec">My own effect (used when you choose “my own”)</p>
        <div className="row">
          <div><label htmlFor="ef">Effect</label><select id="ef" name="effect" defaultValue={f.effect || 'snow'}>{EFFECTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label htmlFor="em">Emoji (for falling emoji)</label><input id="em" name="emoji" maxLength={8} defaultValue={f.emoji || '🎄'} /></div>
          <div><label htmlFor="co">Bar colour</label><input id="co" className="swatch" name="color" type="color" defaultValue={validColor(f.color || '#c0392b')} /></div>
        </div>
        <label htmlFor="gr">Greeting</label><input id="gr" name="greeting" maxLength={120} placeholder="Happy Christmas from our team!" defaultValue={f.greeting || ''} />
        <label className="chk" style={{ marginTop: '.8rem' }}><input type="checkbox" name="public" defaultChecked={!!f.public} /> Also show the effect on my public enquiry form</label>
        <p><button>Save festive settings</button></p>
      </form>
    </>
  );
}
