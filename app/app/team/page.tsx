import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { originOf } from '@/lib/util';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { featuresOf, tierOf, TIERS } from '@/lib/plans';

export default async function Team({ searchParams }: { searchParams: { msg?: string } }) {
  const { supabase, profile, business } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const db = supabaseAdmin();
  const { data: members } = await supabase.from('profiles').select('id,role,full_name').eq('business_id', business.id);
  const rows = await Promise.all((members ?? []).map(async (m: any) => ({ ...m, email: (await db.auth.admin.getUserById(m.id)).data.user?.email })));
  const { data: ld } = await supabase.from('leads').select('assigned_to,status,created_at,first_contacted_at');
  const perf = [...(members ?? []).map((m: any) => ({ id: m.id, name: m.full_name || 'Owner' })), { id: null, name: 'Unassigned' }].map((m: any) => {
    const mine = (ld ?? []).filter((l: any) => (l.assigned_to || null) === m.id);
    const times = mine.filter((l: any) => l.first_contacted_at).map((l: any) => new Date(l.first_contacted_at).getTime() - new Date(l.created_at).getTime());
    return { name: m.name, total: mine.length, waiting: mine.filter((l: any) => l.status === 'new' && !l.first_contacted_at).length, won: mine.filter((l: any) => l.status === 'won').length, avg: times.length ? Math.round(times.reduce((a: number, b: number) => a + b, 0) / times.length / 3600000 * 10) / 10 : null };
  });
  const { data: pending } = await db.from('invitations').select('id,email').eq('business_id', business.id);

  async function invite(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const email = String(f.get('email')).trim().toLowerCase();
    const db = supabaseAdmin();
    const feat = featuresOf(business);
    const { count: pc } = await db.from('profiles').select('id', { count: 'exact', head: true }).eq('business_id', business.id);
    const { count: ic } = await db.from('invitations').select('id', { count: 'exact', head: true }).eq('business_id', business.id);
    if ((pc || 0) + (ic || 0) >= feat.users) redirect(`/app/team?msg=${encodeURIComponent(`Your ${TIERS[tierOf(business)].label} plan allows ${feat.users} team member(s). Upgrade in Billing to add more.`)}`);
    const { data: inv } = await db.from('invitations').insert({ business_id: business.id, email }).select('id').single();
    const { error } = await db.auth.admin.inviteUserByEmail(email, { redirectTo: `${originOf(headers())}/auth/confirm` });
    if (error && inv) await db.from('invitations').delete().eq('id', inv.id);
    revalidatePath('/app/team');
    redirect(`/app/team?msg=${encodeURIComponent(error ? (error.message.includes('already') ? 'That email already has an account.' : error.message) : 'Invitation sent to ' + email)}`);
  }
  async function removeMember(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const db = supabaseAdmin(); const id = String(f.get('id'));
    const { data: m } = await db.from('profiles').select('role,business_id').eq('id', id).single();
    if (m && m.role === 'staff' && m.business_id === business.id) await db.auth.admin.deleteUser(id);
    revalidatePath('/app/team');
  }
  async function cancelInvite(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    await supabaseAdmin().from('invitations').delete().eq('id', String(f.get('id'))).eq('business_id', business.id);
    revalidatePath('/app/team');
  }

  return (
    <>
      <h2>Team</h2>
      {searchParams.msg && <p className="ok">{searchParams.msg}</p>}
      <form action={invite} className="card">
        <h3>Invite a team member</h3>
        <p className="muted">They get an email, set a password, and can work with your leads and customers. They cannot see billing or manage the team.</p>
        <label htmlFor="e">Email</label><input id="e" name="email" type="email" required />
        <p><button>Send invitation</button></p>
      </form>
      <div className="card scroll"><h3>Who is following up?</h3>
        <table><thead><tr><th>Person</th><th>Leads</th><th>Not yet contacted</th><th>Won</th><th>Avg reply time</th></tr></thead><tbody>
          {perf.map((p: any) => <tr key={p.name}><td>{p.name}</td><td>{p.total}</td><td className={p.waiting ? 'err' : ''}>{p.waiting}</td><td>{p.won}</td><td>{p.avg === null ? '-' : p.avg + ' h'}</td></tr>)}
        </tbody></table></div>
      <div className="card scroll">
        <table><tbody>
          {rows.map((m: any) => (
            <tr key={m.id}><td>{m.full_name || m.email}</td><td className="muted">{m.email}</td><td><span className="pill">{m.role}</span></td>
              <td>{m.role === 'staff' && <form action={removeMember}><input type="hidden" name="id" value={m.id} /><button className="ghost">Remove</button></form>}</td></tr>))}
          {(pending ?? []).map((p: any) => (
            <tr key={p.id}><td className="muted">{p.email}</td><td></td><td><span className="pill">invited</span></td>
              <td><form action={cancelInvite}><input type="hidden" name="id" value={p.id} /><button className="ghost">Cancel</button></form></td></tr>))}
        </tbody></table>
      </div>
    </>
  );
}
