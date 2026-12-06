import { redirect } from 'next/navigation';
import { getCtx } from '@/lib/session';
import Locked from '@/components/Locked';
import { featuresOf } from '@/lib/plans';

export default async function NewInvoice({ searchParams }: { searchParams: { lead?: string; err?: string } }) {
  const { supabase, business, profile } = await getCtx();
  if (!featuresOf(business).invoices) return <><h2>New invoice</h2><Locked feature="Invoices" need="business" owner={profile.role === 'owner'} text="Send customers a professional invoice on WhatsApp." /></>;
  const { data: lead } = searchParams.lead ? await supabase.from('leads').select('*').eq('id', searchParams.lead).single() : { data: null };

  async function create(f: FormData) {
    'use server';
    const { supabase, business } = await getCtx();
    if (!featuresOf(business).invoices) redirect('/app/invoices');
    const t = (k: string, n = 200) => String(f.get(k) || '').trim().slice(0, n) || null;
    const items: { description: string; qty: number; price: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const d = t('d_' + i); const qty = Number(f.get('q_' + i) || 1); const price = Number(f.get('p_' + i) || 0);
      if (d && price >= 0) items.push({ description: d, qty: qty > 0 ? qty : 1, price });
    }
    const back = `/app/invoices/new?err=1${f.get('lead') ? '&lead=' + f.get('lead') : ''}`;
    if (!items.length || !t('client_name')) redirect(back);
    const total = items.reduce((n, i) => n + i.qty * i.price, 0);
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: last } = await supabase.from('invoices').select('number').order('number', { ascending: false }).limit(1);
      const { error } = await supabase.from('invoices').insert({
        business_id: business.id, lead_id: t('lead', 40), number: (last?.[0]?.number || 0) + 1 + attempt, client_name: t('client_name'), client_phone: t('client_phone', 40),
        client_email: t('client_email', 160), items, total, notes: t('notes', 600), due_date: t('due_date', 10),
      });
      if (!error) redirect('/app/invoices?new=1');
    }
    redirect(back);
  }

  return (
    <>
      <h2>New invoice</h2>
      {searchParams.err && <p className="err">Add the customer name and at least one item with a price.</p>}
      {!business.account_number && <p className="err small">Tip: add your bank details under Settings first, so they show on the invoice.</p>}
      <form action={create} className="card">
        <input type="hidden" name="lead" value={lead?.id || ''} />
        <div className="row">
          <div><label htmlFor="cn">Customer name *</label><input id="cn" name="client_name" required defaultValue={lead?.name || ''} /></div>
          <div><label htmlFor="cp">Customer phone (WhatsApp)</label><input id="cp" name="client_phone" inputMode="tel" defaultValue={lead?.whatsapp || lead?.phone || ''} /></div>
          <div><label htmlFor="ce">Customer email</label><input id="ce" name="client_email" type="email" defaultValue={lead?.email || ''} /></div>
          <div><label htmlFor="dd">Due date</label><input id="dd" name="due_date" type="date" /></div>
        </div>
        <p className="sec">Items</p>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className="row" key={i} style={{ marginBottom: '.4rem' }}>
            <div><label htmlFor={'d_' + i} className="small">Description {i + 1}</label><input id={'d_' + i} name={'d_' + i} defaultValue={i === 0 && lead?.service ? lead.service : ''} /></div>
            <div><label htmlFor={'q_' + i} className="small">Quantity</label><input id={'q_' + i} name={'q_' + i} type="number" min="1" defaultValue="1" /></div>
            <div><label htmlFor={'p_' + i} className="small">Price each (₦)</label><input id={'p_' + i} name={'p_' + i} type="number" min="0" defaultValue={i === 0 && lead && Number(lead.value) ? String(lead.value) : ''} /></div>
          </div>))}
        <label htmlFor="notes">Notes (optional)</label><textarea id="notes" name="notes" rows={2} />
        <p><button>Create invoice</button></p>
      </form>
    </>
  );
}
