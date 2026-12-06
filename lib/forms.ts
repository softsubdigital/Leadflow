import { featuresOf } from './plans';
export const STD: [string, string][] = [
  ['phone', 'Phone number'], ['whatsapp', 'WhatsApp number'], ['email', 'Email'], ['company', 'Company / organisation'],
  ['location', 'Location / address'], ['service', 'Interested in (product or service)'], ['contact_method', 'Best way to reach them'], ['message', 'Notes / message'],
];
export type CField = { key: string; label: string; type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'yesno' | 'file'; options?: string[]; required?: boolean };
export const stdOn = (b: any) => { const d = b?.std_fields || {}; const o: Record<string, boolean> = {}; STD.forEach(([k]) => (o[k] = d[k] !== false)); return o; };
export const fieldsOf = (b: any): CField[] => {
  const f = featuresOf(b);
  return (Array.isArray(b?.form_fields) ? b.form_fields : []).filter((c: CField) => c.type !== 'file' || f.files).slice(0, f.questions);
};
export function collectCustom(f: FormData, fields: CField[]) {
  const o: Record<string, string> = {};
  for (const c of fields) { const v = String(f.get('cf_' + c.key) || '').trim().slice(0, 500); if (v) o[c.key] = v; }
  return o;
}
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30);

const F = (label: string, type: CField['type'] = 'text', options?: string[], required = false): CField => ({ key: slug(label), label, type, options, required });
export const TEMPLATES: Record<string, { label: string; fields: CField[] }> = {
  realestate: { label: 'Real estate', fields: [F('Looking to', 'select', ['Buy', 'Rent', 'Lease', 'Sell my property'], true), F('Property type', 'select', ['House', 'Apartment', 'Land', 'Commercial', 'Shortlet']), F('Budget (₦)', 'text'), F('Preferred area', 'text'), F('Bedrooms', 'select', ['1', '2', '3', '4', '5+']), F('Payment', 'select', ['Cash', 'Mortgage', 'Instalment']), F('Timeline', 'select', ['Now', '1 to 3 months', '3 to 6 months', 'Just exploring'])] },
  agriculture: { label: 'Agriculture', fields: [F('Buyer type', 'select', ['Individual', 'Retailer', 'Wholesaler', 'Restaurant', 'Processor']), F('Quantity needed', 'text', undefined, true), F('Delivery location', 'text'), F('Needed by', 'date'), F('Order frequency', 'select', ['One-time', 'Weekly', 'Monthly'])] },
  tech: { label: 'Tech / software', fields: [F('Service needed', 'select', ['Website', 'Mobile app', 'Software / system', 'Branding', 'IT support', 'Other'], true), F('Project budget', 'select', ['Under ₦200k', '₦200k to ₦500k', '₦500k to ₦1m', 'Above ₦1m']), F('Timeline', 'select', ['Urgent', '1 month', '1 to 3 months', 'Flexible']), F('Company size', 'select', ['Just me', '2 to 10', '11 to 50', '50+']), F('Current website or system', 'text')] },
  education: { label: 'School / education', fields: [F('Student name', 'text', undefined, true), F('Class or level', 'text'), F('Programme or course', 'text'), F('Preferred start date', 'date'), F('Parent or guardian name', 'text')] },
  retail: { label: 'Retail / supermarket', fields: [F('Product interest', 'text', undefined, true), F('Quantity', 'text'), F('Delivery or pickup', 'select', ['Delivery', 'Pickup']), F('Delivery address', 'text')] },
  health: { label: 'Health / beauty', fields: [F('Service wanted', 'text', undefined, true), F('Preferred date', 'date'), F('Preferred time', 'select', ['Morning', 'Afternoon', 'Evening']), F('First visit?', 'yesno')] },
  jobs: { label: 'Job / recruitment agency', fields: [F('Position applying for', 'text', undefined, true), F('Upload your CV', 'file', undefined, true), F('Years of experience', 'select', ['Less than 1', '1 to 3', '3 to 5', '5 to 10', '10+']), F('Highest qualification', 'select', ['SSCE', 'OND / NCE', 'HND / BSc', 'Masters', 'PhD']), F('Expected salary (₦)', 'text'), F('Available to start', 'select', ['Immediately', 'Within 1 month', 'Within 3 months'])] },
  travel: { label: 'Travel / visa agency', fields: [F('Destination country', 'text', undefined, true), F('Service', 'select', ['Flight ticket', 'Visa assistance', 'Hotel booking', 'Study abroad', 'Tourism package']), F('Travel date', 'date'), F('Return date', 'date'), F('Number of travellers', 'number'), F('Upload passport data page', 'file'), F('Visa type', 'select', ['Tourist', 'Business', 'Student', 'Work', 'Transit'])] },
  general: { label: 'General (no extra fields)', fields: [] },
};
