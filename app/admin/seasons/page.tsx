import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { validColor } from '@/lib/theme';
import { EFFECTS, currentSeason } from '@/lib/season';

export const dynamic = 'force-dynamic';

async function requireSuper() {
  const { profile } = await getCtx();
  if (profile.role !== 'super_admin') redirect('/app');
}

export default async function Seasons({ searchParams }: { searchParams: { err?: string } }) {
  await requireSuper();
  const db = supabaseAdmin();
  const { data } = await db.from('seasons').select('*').order('start_date', { ascending: false });
  const live = await currentSeason();

  async function addSeason(f: FormData) {
    'use server';
    await requireSuper();
    const t = (k: string, n: number) => String(f.get(k) || '').trim().slice(0, n);
    const effect = EFFECTS.some(([k]) => k === String(f.get('effect'))) ? String(f.get('effect')) : 'snow';
    const start = t('start', 10), end = t('end', 10);
    if (!t('name', 80) || !t('greeting', 160) || !start || !end || end < start) redirect('/admin/seasons?err=bad');
    const { error } = await supabaseAdmin().from('seasons').insert({ name: t('name', 80), greeting: t('greeting', 160), effect, emoji: t('emoji', 8) || '✨', color: validColor(t('color', 7)), start_date: start, end_date: end, show_login: f.get('login') === 'on', show_dashboard: f.get('dash') === 'on' });
    if (error) redirect('/admin/seasons?err=db');
    revalidatePath('/admin/seasons');
    redirect('/admin/seasons');
  }
  async function toggle(f: FormData) {
    'use server';
    await requireSuper();
    await supabaseAdmin().from('seasons').update({ active: String(f.get('active')) !== 'true' }).eq('id', String(f.get('id')));
    revalidatePath('/admin/seasons');
  }
  async function remove(f: FormData) {
    'use server';
    await requireSuper();
    await supabaseAdmin().from('seasons').delete().eq('id', String(f.get('id')));
    revalidatePath('/admin/seasons');
  }

  return (
    <>
      <nav className="nav"><b>LeadFlow Super Admin</b><Link href="/admin">Back to admin</Link>
        <form action="/api/signout" method="post"><button className="ghost">Sign out</button></form></nav>
      <main className="wrap">
        <h2>Festive seasons</h2>
        <p className="muted">Add a season once, with its dates, and it switches on and off by itself. It shows on the home and sign-in pages, and on dashboards of businesses that follow LeadFlow’s theme.</p>
        <div className="card"><h3>Live today</h3><p style={{ margin: 0 }}>{live ? <><b>{live.name}</b> ({live.effect}), until {live.end_date}</> : 'No season is running today.'}</p></div>
        {searchParams.err && <p className="err">{searchParams.err === 'bad' ? 'Please fill every box, and make the end date after the start date.' : 'Could not save. Run upgrade9.sql in Supabase first.'}</p>}
        <form action={addSeason} className="card"><h3>Add a season</h3>
          <div className="row">
            <div><label htmlFor="n">Name</label><input id="n" name="name" required placeholder="Eid 2027" /></div>
            <div><label htmlFor="e">Effect</label><select id="e" name="effect">{EFFECTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label htmlFor="em">Emoji</label><input id="em" name="emoji" maxLength={8} defaultValue="🎉" /></div>
            <div><label htmlFor="c">Bar colour</label><input id="c" className="swatch" name="color" type="color" defaultValue="#c0392b" /></div>
            <div><label htmlFor="s">Starts</label><input id="s" name="start" type="date" required /></div>
            <div><label htmlFor="d">Ends</label><input id="d" name="end" type="date" required /></div>
          </div>
          <label htmlFor="g">Greeting</label><input id="g" name="greeting" required maxLength={160} placeholder="Eid Mubarak from all of us at LeadFlow!" />
          <label className="chk"><input type="checkbox" name="login" defaultChecked /> Show on home and sign-in pages</label>
          <label className="chk"><input type="checkbox" name="dash" defaultChecked /> Show on business dashboards that follow LeadFlow’s theme</label>
          <p><button>Add season</button></p></form>
        <div className="card scroll"><h3>All seasons</h3>
          <table><thead><tr><th>Name</th><th>Dates</th><th>Effect</th><th>Status</th><th></th></tr></thead><tbody>
            {(data ?? []).map((s: any) => (
              <tr key={s.id}><td>{s.emoji} {s.name}</td><td>{s.start_date} to {s.end_date}</td><td>{s.effect}</td><td>{s.active ? 'on' : 'paused'}</td>
                <td style={{ display: 'flex', gap: '.4rem' }}>
                  <form action={toggle}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={String(s.active)} /><button className="ghost sm">{s.active ? 'Pause' : 'Turn on'}</button></form>
                  <form action={remove}><input type="hidden" name="id" value={s.id} /><button className="ghost sm">Delete</button></form></td></tr>))}
          </tbody></table></div>
      </main>
    </>
  );
}
