import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { INDUSTRIES } from '@/lib/util';
import { validColor } from '@/lib/theme';
import { featuresOf } from '@/lib/plans';

const SECTIONS: [string, string][] = [['money', 'Money on the table (green box)'], ['stats', 'Numbers at the top'], ['followups', 'Follow-ups due today'], ['share', 'Share links box'], ['recent', 'Latest leads']];

export default async function Settings({ searchParams }: { searchParams: { saved?: string; err?: string; why?: string } }) {
  const { profile, business } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const feat = featuresOf(business);
  const layout: Record<string, number> = { money: 1, stats: 2, followups: 3, share: 4, recent: 5, ...(business.dashboard_layout || {}) };

  async function save(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const db = supabaseAdmin();
    const t = (k: string, n = 200) => String(f.get(k) || '').trim().slice(0, n) || null;
    const canBrand = featuresOf(business).branding;
    let logo_url = business.logo_url;
    if (f.get('remove_logo') === 'on') logo_url = null;
    const file = f.get('logo') as File | null;
    if (file && typeof file !== 'string' && file.size > 0) {
      if (file.size > 1_500_000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) redirect('/app/settings?err=logo');
      const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
      const path = `${business.id}/logo-${Date.now()}.${ext}`;
      const { error } = await db.storage.from('logos').upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: true });
      if (error) redirect('/app/settings?err=upload');
      logo_url = db.storage.from('logos').getPublicUrl(path).data.publicUrl;
    }
    const dl: Record<string, number> = {};
    SECTIONS.forEach(([k]) => { dl[k] = Math.max(0, Math.min(9, Math.floor(Number(f.get('pos_' + k) || 0)))); });
    const { error: saveErr } = await db.from('businesses').update({
      name: t('name', 120) || business.name, industry: t('industry', 80), phone: t('phone', 40), whatsapp: t('whatsapp', 40), email: t('email', 160),
      address: t('address', 300), bank_name: t('bank_name', 80), account_number: t('account_number', 20), account_name: t('account_name', 120), services: t('services', 600), description: t('description', 500),
      brand_color: canBrand ? validColor(String(f.get('brand_color'))) : business.brand_color, logo_url, lead_label: t('lead_label', 30), customer_label: t('customer_label', 30), dashboard_layout: dl, wa_new: t('wa_new', 400), wa_followup: t('wa_followup', 400),
    }).eq('id', business.id);
    if (saveErr) redirect(`/app/settings?err=save&why=${encodeURIComponent(saveErr.message.slice(0, 120))}`);
    revalidatePath('/app', 'layout');
    redirect('/app/settings?saved=1');
  }

  return (
    <>
      <h2>Settings</h2>
      <div className="tabs"><Link className="on" href="/app/settings">Business &amp; look</Link><Link href="/app/settings/forms">Forms &amp; fields</Link><Link href="/app/settings/plan">Plan &amp; features</Link><Link href="/app/settings/templates">Templates</Link><Link href="/app/settings/festive">Festive</Link></div>
      {searchParams.saved && <p className="ok">Saved.</p>}
      {searchParams.err === 'save' && <p className="err">Could not save your settings: {searchParams.why}. Run the latest SQL file in Supabase, then try again.</p>}
      {searchParams.err && searchParams.err !== 'save' && <p className="err">{searchParams.err === 'logo' ? 'Logo must be a PNG, JPG or WebP image under 1.5 MB.' : 'Could not upload the logo. Make sure you ran upgrade3.sql in Supabase.'}</p>}
      <form action={save}>
        <div className="card"><h3>Business profile</h3>
          <div className="row">
            <div><label htmlFor="name">Business name</label><input id="name" name="name" required defaultValue={business.name} /></div>
            <div><label htmlFor="industry">Type of business</label><select id="industry" name="industry" defaultValue={business.industry || ''}><option value="">Choose…</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></div>
            <div><label htmlFor="whatsapp">WhatsApp number</label><input id="whatsapp" name="whatsapp" placeholder="08012345678" defaultValue={business.whatsapp || ''} /></div>
            <div><label htmlFor="phone">Phone number</label><input id="phone" name="phone" defaultValue={business.phone || ''} /></div>
            <div><label htmlFor="email">Business email</label><input id="email" name="email" type="email" defaultValue={business.email || ''} /></div>
            <div><label htmlFor="address">Address</label><input id="address" name="address" defaultValue={business.address || ''} /></div>
          </div>
          <p className="sec">Where customers pay you (shown on your invoices)</p>
          <div className="row">
            <div><label htmlFor="bank_name">Bank name</label><input id="bank_name" name="bank_name" defaultValue={business.bank_name || ''} /></div>
            <div><label htmlFor="account_number">Account number</label><input id="account_number" name="account_number" inputMode="numeric" defaultValue={business.account_number || ''} /></div>
            <div><label htmlFor="account_name">Account name</label><input id="account_name" name="account_name" defaultValue={business.account_name || ''} /></div>
          </div>
          <label htmlFor="services">Products or services you offer (separate with commas)</label>
          <input id="services" name="services" placeholder="Land sales, Property management, Site inspection" defaultValue={business.services || ''} />
          <label htmlFor="description">Short description (shown on your enquiry form)</label>
          <textarea id="description" name="description" rows={2} defaultValue={business.description || ''} />
        </div>

        <div className="card"><h3>Logo and colour</h3>
          {!feat.branding && <p className="small err">🔒 Brand colour is on the Business plan (your logo works on every plan). <Link href="/app/billing">Upgrade to unlock</Link></p>}
          <div className="row">
            <div><label htmlFor="logo">Logo (PNG, JPG or WebP, under 1.5 MB)</label><input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" />
              {business.logo_url && <><p><img src={business.logo_url} alt="Current logo" style={{ height: 56, borderRadius: 10 }} /></p><label className="chk"><input type="checkbox" name="remove_logo" /> Remove logo</label></>}</div>
            <div><label htmlFor="brand_color">Brand colour</label><input id="brand_color" className="swatch" disabled={!feat.branding} name="brand_color" type="color" defaultValue={validColor(business.brand_color)} />
              <p className="small muted">Used for your menu bar, buttons and enquiry form.</p></div>
          </div>
        </div>

        <div className="card"><h3>Names and dashboard layout</h3>
          <div className="row">
            <div><label htmlFor="lead_label">What do you call your leads?</label><input id="lead_label" name="lead_label" placeholder="Leads (e.g. Prospects, Enquiries, Buyers)" defaultValue={business.lead_label || ''} /></div>
            <div><label htmlFor="customer_label">What do you call your customers?</label><input id="customer_label" name="customer_label" placeholder="Customers (e.g. Clients, Members, Tenants)" defaultValue={business.customer_label || ''} /></div>
          </div>
          <p className="sec">Overview page: order of sections (1 is first, 0 hides it)</p>
          <div className="row">{SECTIONS.map(([k, label]) => <div key={k}><label htmlFor={'pos_' + k}>{label}</label><input id={'pos_' + k} name={'pos_' + k} type="number" min="0" max="9" defaultValue={layout[k]} /></div>)}</div>
        </div>
        <div className="card"><h3>WhatsApp messages</h3>
          <p className="small muted">The message that opens when you tap WhatsApp on Follow-ups. Use {'{name}'}, {'{service}'} and {'{business}'}.</p>
          <label htmlFor="wa_new">First message to a new enquiry</label><textarea id="wa_new" name="wa_new" rows={2} placeholder="Hello {name}, thank you for reaching out to {business} about {service}. How can I help you today?" defaultValue={business.wa_new || ''} />
          <label htmlFor="wa_followup">Follow-up message</label><textarea id="wa_followup" name="wa_followup" rows={2} placeholder="Hello {name}, I’m following up on your enquiry about {service}. Are you still interested?" defaultValue={business.wa_followup || ''} /></div>
        <p><button>Save settings</button></p>
      </form>
    </>
  );
}
