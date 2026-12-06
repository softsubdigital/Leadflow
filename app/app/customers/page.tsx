import { revalidatePath } from 'next/cache';
import { getCtx, access } from '@/lib/session';
import { waLink, telLink } from '@/lib/util';

export default async function Customers({ searchParams }: { searchParams: { q?: string } }) {
  const { supabase, business } = await getCtx();
  const { canWrite } = access(business);
  const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
  const q = (searchParams.q || '').toLowerCase();
  const customers = (data ?? []).filter((c: any) => !q || [c.name, c.phone, c.email, c.company, c.city, c.tags].join(' ').toLowerCase().includes(q));

  async function addCustomer(f: FormData) {
    'use server';
    const { supabase, business } = await getCtx();
    const t = (k: string, n = 300) => String(f.get(k) || '').trim().slice(0, n) || null;
    const phone = t('phone', 40);
    await supabase.from('customers').insert({
      business_id: business.id, name: t('name', 120), company: t('company', 120), phone, whatsapp: t('whatsapp', 40) || phone, email: t('email', 160),
      address: t('address', 300), city: t('city', 80), tags: t('tags', 200), birthday: t('birthday', 10), notes: t('notes', 2000),
    });
    revalidatePath('/app/customers');
  }
  async function remove(f: FormData) {
    'use server';
    const { supabase } = await getCtx();
    await supabase.from('customers').delete().eq('id', String(f.get('id')));
    revalidatePath('/app/customers');
  }

  return (
    <>
      <div className="head"><h2>{business.customer_label || 'Customers'}</h2><a className="btn ghost sm" href="/api/export?type=customers">Export CSV</a></div>
      {canWrite && (
        <details className="card" open={(data ?? []).length === 0}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>+ Add a customer</summary>
          <form action={addCustomer}>
            <div className="row">
              <div><label htmlFor="name">Full name *</label><input id="name" name="name" required /></div>
              <div><label htmlFor="company">Company / organisation</label><input id="company" name="company" /></div>
              <div><label htmlFor="phone">Phone</label><input id="phone" name="phone" inputMode="tel" /></div>
              <div><label htmlFor="whatsapp">WhatsApp (if different)</label><input id="whatsapp" name="whatsapp" inputMode="tel" /></div>
              <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" /></div>
              <div><label htmlFor="address">Address</label><input id="address" name="address" /></div>
              <div><label htmlFor="city">City / state</label><input id="city" name="city" /></div>
              <div><label htmlFor="tags">Tags (commas)</label><input id="tags" name="tags" placeholder="VIP, wholesale" /></div>
              <div><label htmlFor="birthday">Birthday</label><input id="birthday" name="birthday" type="date" /></div>
            </div>
            <label htmlFor="notes">Notes</label><textarea id="notes" name="notes" rows={3} />
            <p><button>Save customer</button></p>
          </form>
        </details>)}
      <form className="head" method="get"><input name="q" placeholder="Search customers…" defaultValue={searchParams.q || ''} style={{ maxWidth: 320 }} /><button className="ghost sm">Search</button></form>
      <div className="card">
        {customers.length === 0 ? <p className="muted">No customers yet. Add one above, or mark a lead as won and tap “Make customer”.</p> : customers.map((c: any) => (
          <div className="item" key={c.id}>
            <div className="item-main"><div style={{ display: 'flex', alignItems: 'center' }}><span className="avatar">{String(c.name)[0]?.toUpperCase()}</span>
              <div><b>{c.name}</b><div className="muted small">{[c.company, c.city, c.address].filter(Boolean).join(' · ')}</div></div></div>
              {c.tags && <p>{String(c.tags).split(',').map((t: string) => <span key={t} className="pill" style={{ marginRight: 4 }}>{t.trim()}</span>)}</p>}
              {c.notes && <p className="small">{c.notes}</p>}</div>
            <div className="item-side"><div className="acts">
              {(c.whatsapp || c.phone) && <a className="btn wa sm" target="_blank" href={waLink(c.whatsapp || c.phone, `Hello ${c.name}, `)}>WhatsApp</a>}
              {c.phone && <a className="btn ghost sm" href={telLink(c.phone)}>Call</a>}
              {c.email && <a className="btn ghost sm" href={`mailto:${c.email}`}>Email</a>}
              {canWrite && <form action={remove}><input type="hidden" name="id" value={c.id} /><button className="ghost sm">Delete</button></form>}
            </div></div>
          </div>))}
      </div>
    </>
  );
}
