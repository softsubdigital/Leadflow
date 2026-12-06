import { stdOn, fieldsOf } from '@/lib/forms';
import { listOf } from '@/lib/util';
import CustomFields from './CustomFields';

// One form body used by both the dashboard "Add a lead" form and the public enquiry form,
// so each business sees only the fields it chose in Settings > Forms.
export default function LeadFields({ business, mode, extra, single }: { business: any; mode: 'dash' | 'public'; extra?: React.ReactNode; single?: boolean }) {
  const on = stdOn(business); const services = listOf(business.services); const pub = mode === 'public';
  return (
    <>
      <div className={single ? 'row one' : 'row'}>
        <div><label htmlFor="name">{pub ? 'Your name *' : 'Full name *'}</label><input id="name" name="name" required maxLength={120} autoComplete={pub ? 'name' : 'off'} /></div>
        {on.phone && <div><label htmlFor="phone">Phone number</label><input id="phone" name="phone" inputMode="tel" /></div>}
        {on.whatsapp && <div><label htmlFor="whatsapp">WhatsApp (if different)</label><input id="whatsapp" name="whatsapp" inputMode="tel" /></div>}
        {on.email && <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" /></div>}
        {on.company && <div><label htmlFor="company">Company / organisation</label><input id="company" name="company" /></div>}
        {on.location && <div><label htmlFor="location">{pub ? 'Your location' : 'Location / address'}</label><input id="location" name="location" /></div>}
        {on.service && <div><label htmlFor="service">{pub ? 'What do you need?' : 'Interested in'}</label>
          {services.length ? <select id="service" name="service"><option value="">Choose…</option>{services.map((s) => <option key={s}>{s}</option>)}<option>Other</option></select> : <input id="service" name="service" />}</div>}
        {on.contact_method && <div><label htmlFor="contact_method">Best way to reach {pub ? 'you' : 'them'}</label><select id="contact_method" name="contact_method"><option>WhatsApp</option><option>Phone call</option><option>Email</option></select></div>}
        <CustomFields fields={fieldsOf(business)} />
        {extra}
      </div>
      {on.message && <><label htmlFor="message">{pub ? 'Tell us more' : 'Notes'}</label><textarea id="message" name="message" rows={3} maxLength={2000} /></>}
    </>
  );
}
