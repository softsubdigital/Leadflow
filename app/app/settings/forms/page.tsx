import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCtx } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { STD, TEMPLATES, stdOn, fieldsOf, slug, type CField } from '@/lib/forms';
import { featuresOf } from '@/lib/plans';

const TYPES: [string, string][] = [['text', 'Short text'], ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown'], ['yesno', 'Yes / No'], ['textarea', 'Long text'], ['file', 'File upload']];

export default async function FormSettings({ searchParams }: { searchParams: { saved?: string; locked?: string; capped?: string; err?: string; why?: string } }) {
  const { profile, business } = await getCtx();
  if (profile.role !== 'owner') redirect('/app');
  const fs: any = business.form_style || {};
  const feat = featuresOf(business); const on = stdOn(business); const fields = fieldsOf(business);
  const rows: (CField | null)[] = [...fields, ...Array(Math.max(0, Math.min(3, feat.questions - fields.length))).fill(null)];

  async function saveAll(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const std: Record<string, boolean> = {};
    STD.forEach(([k]) => { std[k] = f.get('std_' + k) === 'on'; });
    const feat = featuresOf(business);
    const out: CField[] = []; const used = new Set<string>(); const n = Number(f.get('n') || 0);
    for (let i = 0; i < n && out.length < Math.min(20, feat.questions); i++) {
      const label = String(f.get('l_' + i) || '').trim().slice(0, 60); if (!label) continue;
      const type = String(f.get('t_' + i)) as CField['type'];
      if (type === 'file' && !feat.files) continue;
      let key = String(f.get('k_' + i) || '') || slug(label) || 'field'; while (used.has(key)) key += '_' + i; used.add(key);
      const options = type === 'select' ? String(f.get('o_' + i) || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 30) : undefined;
      out.push({ key, label, type: TYPES.some(([v]) => v === type) ? type : 'text', options, required: f.get('r_' + i) === 'on' });
    }
    const t = (k: string, n: number) => String(f.get(k) || '').trim().slice(0, n) || null;
    const form_style = { title: t('title', 80), intro: t('intro', 300), button: t('button', 30), thanks: t('thanks', 300), cols: Number(f.get('cols')) === 1 ? 1 : 2, logo: f.get('logo') === 'on', wa: f.get('wa') === 'on', address: f.get('address') === 'on' };
    const { error } = await supabaseAdmin().from('businesses').update({ std_fields: std, form_fields: out, form_style }).eq('id', business.id);
    if (error) redirect(`/app/settings/forms?err=save&why=${encodeURIComponent(error.message.slice(0, 120))}`);
    revalidatePath('/app', 'layout');
    redirect('/app/settings/forms?saved=1');
  }
  async function applyTemplate(f: FormData) {
    'use server';
    const { profile, business } = await getCtx();
    if (profile.role !== 'owner') redirect('/app');
    const tpl = TEMPLATES[String(f.get('tpl'))]; if (!tpl) return;
    const feat = featuresOf(business);
    if (!feat.templates) redirect('/app/settings/forms?locked=templates');
    const keep = tpl.fields.filter((c) => c.type !== 'file' || feat.files).slice(0, feat.questions);
    const { error } = await supabaseAdmin().from('businesses').update({ form_fields: keep }).eq('id', business.id);
    if (error) redirect(`/app/settings/forms?err=save&why=${encodeURIComponent(error.message.slice(0, 120))}`);
    revalidatePath('/app', 'layout');
    redirect(`/app/settings/forms?saved=1${keep.length < tpl.fields.length ? '&capped=1' : ''}`);
  }

  return (
    <>
      <h2>Settings</h2>
      <div className="tabs"><Link href="/app/settings">Business &amp; look</Link><Link className="on" href="/app/settings/forms">Forms &amp; fields</Link><Link href="/app/settings/plan">Plan &amp; features</Link><Link href="/app/settings/templates">Templates</Link><Link href="/app/settings/festive">Festive</Link></div>
      {searchParams.saved && <p className="ok">Saved. Your enquiry form and Add form now use these fields.</p>}
      {searchParams.err === 'save' && <p className="err">Could not save: {searchParams.why}. Run the latest SQL files in Supabase (upgrade5.sql especially), then try again.</p>}
      {searchParams.locked && <p className="err">🔒 Industry templates are on the Business plan. <Link href="/app/billing">Upgrade to unlock</Link></p>}
      {searchParams.capped && <p className="err">Some questions were left out because of your plan (custom questions: {feat.questions > 20 ? 'unlimited' : feat.questions}; file uploads need Pro). <Link href="/app/billing">See plans</Link></p>}
      <div className="card"><h3>What your public form asks right now</h3>
        <p className="muted small" style={{ margin: 0 }}>Name{STD.filter(([k]) => on[k]).map(([, label]) => ', ' + label.toLowerCase()).join('')}{fields.length ? '. Your own questions: ' + fields.map((c) => c.label).join(', ') : '.'}</p>
        <p className="small" style={{ marginBottom: 0 }}><a href={`/e/${business.slug}`} target="_blank">Open my public form</a> (refresh it after saving). Change anything below, then press <b>Save form settings</b> once at the bottom.</p></div>
      <div className="card"><h3>Start from a template</h3>
        <p className="muted small">Pick your industry to get the right questions. This replaces your extra fields below. You can edit them after.</p>
        <div className="acts" style={{ justifyContent: 'flex-start' }}>{Object.entries(TEMPLATES).map(([k, t]) => <form key={k} action={applyTemplate}><input type="hidden" name="tpl" value={k} /><button className="ghost sm">{t.label}</button></form>)}</div></div>

      <form action={saveAll}>
      <div className="card"><h3>How your public form looks</h3>
        <p className="muted small">This is the page your customers open from your link. <a href={`/e/${business.slug}`} target="_blank">Preview your form</a></p>
        <div className="row">
          <div><label htmlFor="title">Heading</label><input id="title" name="title" placeholder={business.name} defaultValue={fs.title || ''} /></div>
          <div><label htmlFor="button">Button text</label><input id="button" name="button" placeholder="Send enquiry" defaultValue={fs.button || ''} /></div>
          <div><label htmlFor="cols">Layout</label><select id="cols" name="cols" defaultValue={fs.cols === 1 ? '1' : '2'}><option value="2">Two columns</option><option value="1">One column (best on phones)</option></select></div>
        </div>
        <label htmlFor="intro">Welcome message</label><textarea id="intro" name="intro" rows={2} defaultValue={fs.intro || ''} />
        <label htmlFor="thanks">Message after they send</label><textarea id="thanks" name="thanks" rows={2} defaultValue={fs.thanks || ''} />
        <div className="row" style={{ marginTop: '.6rem' }}>
          <label className="chk"><input type="checkbox" name="logo" defaultChecked={fs.logo !== false} /> Show my logo</label>
          <label className="chk"><input type="checkbox" name="address" defaultChecked={fs.address !== false} /> Show my address</label>
          <label className="chk"><input type="checkbox" name="wa" defaultChecked={fs.wa !== false} /> Show the WhatsApp chat button</label>
        </div>
        </div>
        <div className="card"><h3>Standard questions</h3>
          <p className="muted small">Tick the questions you want to ask. Name is always asked.</p>
          <div className="row">{STD.map(([k, label]) => <label className="chk" key={k}><input type="checkbox" name={'std_' + k} defaultChecked={on[k]} /> {label}</label>)}</div></div>

        <div className="card"><h3>Your own questions</h3>
          <p className="muted small">Add anything specific to your business, like property type or quantity needed. For a dropdown, list the choices separated by commas. To delete a question, clear its label.</p>
          <input type="hidden" name="n" value={rows.length} />
          {rows.map((c, i) => (
            <div className="row" key={i} style={{ paddingBottom: '.8rem', marginBottom: '.8rem', borderBottom: '1px dashed var(--line)' }}>
              <input type="hidden" name={'k_' + i} defaultValue={c?.key || ''} />
              <div><label htmlFor={'l_' + i}>Question {i + 1}</label><input id={'l_' + i} name={'l_' + i} defaultValue={c?.label || ''} placeholder={c ? '' : 'e.g. Property type'} /></div>
              <div><label htmlFor={'t_' + i}>Answer type</label><select id={'t_' + i} name={'t_' + i} defaultValue={c?.type || 'text'}>{TYPES.filter(([v]) => v !== 'file' || feat.files).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              <div><label htmlFor={'o_' + i}>Dropdown choices</label><input id={'o_' + i} name={'o_' + i} defaultValue={(c?.options || []).join(', ')} placeholder="House, Land, Apartment" /></div>
              <label className="chk"><input type="checkbox" name={'r_' + i} defaultChecked={!!c?.required} /> Required</label>
            </div>))}
          <p className="small muted">Need more than 3 new questions? Save, then reload this page to get 3 more empty rows.</p>
        </div>
        <p><button style={{ width: '100%', padding: '.9rem' }}>Save form settings</button></p>
      </form>
    </>
  );
}
