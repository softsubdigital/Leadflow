import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { themeStyle } from '@/lib/theme';
import { waLink } from '@/lib/util';
import { naira, featuresOf } from '@/lib/plans';

export const dynamic = 'force-dynamic';

export default async function PublicInvoice({ params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const db = supabaseAdmin();
  const { data: inv } = await db.from('invoices').select('*').eq('public_id', params.id).single();
  if (!inv) notFound();
  const { data: b } = await db.from('businesses').select('plan,subscription_status,name,logo_url,brand_color,whatsapp,phone,address,bank_name,account_number,account_name').eq('id', inv.business_id).single();
  if (!b) notFound();
  const items: any[] = Array.isArray(inv.items) ? inv.items : [];
  return (
    <main className="enq" style={themeStyle(featuresOf(b).branding ? b.brand_color : null)}>
      <div className="head-card">{b.logo_url && <img className="lg" src={b.logo_url} alt="" />}<h2 style={{ margin: 0 }}>{b.name}</h2>
        <p>Invoice #{inv.number}{inv.due_date ? ` · due ${inv.due_date}` : ''}</p>{b.address && <p className="small">📍 {b.address}</p>}</div>
      <div className="card">
        <p style={{ margin: 0 }}><span className="muted small">Billed to</span><br /><b>{inv.client_name}</b></p>
        <div className="scroll" style={{ marginTop: '.8rem' }}><table><tbody>
          {items.map((i, k) => <tr key={k}><td style={{ whiteSpace: 'normal' }}>{i.description}</td><td>{i.qty} × {naira(Number(i.price))}</td><td style={{ textAlign: 'right' }}>{naira(i.qty * i.price)}</td></tr>)}
          <tr><td colSpan={2}><b>Total</b></td><td style={{ textAlign: 'right' }}><b>{naira(Number(inv.total))}</b></td></tr></tbody></table></div>
        {inv.notes && <p className="small muted">{inv.notes}</p>}
        {inv.status === 'paid' && <p className="ok"><b>✔ PAID. Thank you!</b></p>}
        {inv.status === 'void' && <p className="err"><b>This invoice was cancelled.</b></p>}
      </div>
      {inv.status === 'sent' && (
        <div className="card"><h3>How to pay</h3>
          {b.account_number ? <p style={{ margin: 0 }}>Bank: <b>{b.bank_name}</b><br />Account number: <b>{b.account_number}</b><br />Account name: <b>{b.account_name}</b></p> : <p className="muted">Contact {b.name} for payment details.</p>}
          {(b.whatsapp || b.phone) && <p><a className="btn wa" target="_blank" href={waLink(b.whatsapp || b.phone, `Hello, I have paid invoice #${inv.number} (${naira(Number(inv.total))}) for ${inv.client_name}.`)}>I have paid: tell {b.name}</a></p>}
        </div>)}
    </main>
  );
}
