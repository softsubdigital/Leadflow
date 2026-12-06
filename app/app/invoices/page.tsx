import Link from 'next/link';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { getCtx, access } from '@/lib/session';
import { originOf, waLink } from '@/lib/util';
import { naira } from '@/lib/plans';
import CopyButton from '@/components/CopyButton';
import Locked from '@/components/Locked';
import { featuresOf } from '@/lib/plans';

export default async function Invoices({ searchParams }: { searchParams: { new?: string } }) {
  const { supabase, business, profile } = await getCtx();
  const { canWrite } = access(business);
  if (!featuresOf(business).invoices) return <><h2>Invoices</h2><Locked feature="Invoices" need="business" owner={profile.role === 'owner'} text="Send customers a professional invoice on WhatsApp, track who has paid, and turn paid invoices into won leads." /></>;
  const { data } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
  const origin = originOf(headers());
  const paidTotal = (data ?? []).filter((i: any) => i.status === 'paid').reduce((n: number, i: any) => n + Number(i.total), 0);
  const owed = (data ?? []).filter((i: any) => i.status === 'sent').reduce((n: number, i: any) => n + Number(i.total), 0);

  async function markPaid(f: FormData) {
    'use server';
    const { supabase, business, profile } = await getCtx();
    const id = String(f.get('id'));
    const { data: inv } = await supabase.from('invoices').select('*').eq('id', id).single();
    if (!inv || inv.status !== 'sent') return;
    await supabase.from('invoices').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', id);
    if (inv.lead_id) {
      await supabase.from('leads').update({ status: 'won', value: inv.total, last_contacted_at: new Date().toISOString() }).eq('id', inv.lead_id);
      await supabase.from('lead_activities').insert({ business_id: business.id, lead_id: inv.lead_id, user_id: profile.id, kind: 'status', note: `Invoice #${inv.number} paid. Lead marked won.` });
    }
    revalidatePath('/app/invoices'); revalidatePath('/app/leads');
  }
  async function voidInvoice(f: FormData) {
    'use server';
    const { supabase } = await getCtx();
    await supabase.from('invoices').update({ status: 'void' }).eq('id', String(f.get('id'))).eq('status', 'sent');
    revalidatePath('/app/invoices');
  }

  return (
    <>
      <div className="head"><h2>Invoices</h2>{canWrite && <Link className="btn sm" href="/app/invoices/new">+ New invoice</Link>}</div>
      {searchParams.new && <p className="ok">Invoice created. Send it to your customer with the WhatsApp button below.</p>}
      {!business.account_number && <p className="err small">Add your bank details under Settings so customers know where to pay.</p>}
      <div className="grid"><div className="card stat" style={{ ['--c' as any]: '#f5a524' }}><b>{naira(owed)}</b><span>Waiting to be paid</span></div>
        <div className="card stat" style={{ ['--c' as any]: '#0d6b3f' }}><b>{naira(paidTotal)}</b><span>Paid</span></div></div>
      <div className="card">
        {(data ?? []).length === 0 ? <p className="muted">No invoices yet. Open a lead and tap Invoice, or create one above.</p> : (data ?? []).map((i: any) => {
          const url = `${origin}/i/${i.public_id}`;
          const msg = `Hello ${i.client_name}, here is your invoice #${i.number} for ${naira(Number(i.total))} from ${business.name}: ${url}`;
          return (
            <div className="item" key={i.id}>
              <div className="item-main"><b>#{i.number} · {i.client_name}</b> <span className={`pill ${i.status === 'paid' ? 's-won' : i.status === 'void' ? 's-lost' : 's-contacted'}`}>{i.status === 'sent' ? 'unpaid' : i.status}</span>
                <div className="muted small">{naira(Number(i.total))}{i.due_date ? ` · due ${i.due_date}` : ''} · {new Date(i.created_at).toLocaleDateString('en-NG')}</div></div>
              <div className="item-side"><div className="acts">
                <a className="btn wa sm" target="_blank" href={i.client_phone ? waLink(i.client_phone, msg) : `https://wa.me/?text=${encodeURIComponent(msg)}`}>Send on WhatsApp</a>
                <a className="btn ghost sm" target="_blank" href={url}>View</a><CopyButton text={url} />
                {canWrite && i.status === 'sent' && <><form action={markPaid}><input type="hidden" name="id" value={i.id} /><button className="sm">Mark paid</button></form>
                  <form action={voidInvoice}><input type="hidden" name="id" value={i.id} /><button className="ghost sm">Void</button></form></>}
              </div></div>
            </div>);
        })}
      </div>
    </>
  );
}
