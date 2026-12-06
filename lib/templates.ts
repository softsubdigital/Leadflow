export const PLACEHOLDERS = '{first_name}, {name}, {service}, {business}, {phone}';

// Fills the blanks in a template for one lead
export function fill(text: string, lead: any, b: any) {
  const name = String(lead?.name || '').trim();
  const map: Record<string, string> = { name: name || 'there', first_name: name.split(' ')[0] || 'there', service: lead?.service || 'your request', business: b?.name || '', phone: b?.whatsapp || b?.phone || '' };
  return String(text || '').replace(/\{(name|first_name|service|business|phone)\}/g, (_m, k) => map[k]);
}

export const DEFAULT_AUTOREPLY = {
  subject: 'Thank you for contacting {business}',
  body: 'Hello {first_name},\n\nThank you for contacting {business} about {service}. We have received your enquiry and will get back to you shortly.\n\nBest regards,\n{business}',
};

type S = { name: string; channel: 'email' | 'whatsapp'; subject: string | null; body: string };
const BASE: S[] = [
  { name: 'Thank you for your enquiry', channel: 'email', subject: 'Thank you for contacting {business}', body: 'Hello {first_name},\n\nThank you for contacting {business} about {service}. We have received your message and will get back to you shortly.\n\nBest regards,\n{business}' },
  { name: 'Quick follow-up', channel: 'whatsapp', subject: null, body: 'Hello {first_name}, this is {business} following up on {service}. Are you still interested?' },
  { name: 'Quote or price sent', channel: 'email', subject: 'Your quote from {business}', body: 'Hello {first_name},\n\nPlease find our quote for {service}. Let us know if you have any questions and we will be glad to help.\n\nBest regards,\n{business}' },
  { name: 'Thanks after purchase', channel: 'whatsapp', subject: null, body: 'Hello {first_name}, thank you for choosing {business}! If you need anything else, just message us here.' },
];
const EXTRA: Record<string, S[]> = {
  'Real estate': [{ name: 'Inspection invitation', channel: 'whatsapp', subject: null, body: 'Hello {first_name}, we would like to invite you for an inspection of {service}. Which day this week suits you?' }],
  'Agriculture': [{ name: 'Delivery confirmation', channel: 'whatsapp', subject: null, body: 'Hello {first_name}, we can deliver {service}. Please confirm the quantity, location and the date you need it.' }],
  'Technology / Software': [{ name: 'Project call invitation', channel: 'email', subject: 'Let us talk about your project', body: 'Hello {first_name},\n\nThanks for reaching out about {service}. Can we have a short call this week to understand what you need?\n\nBest regards,\n{business}' }],
  'Education / School': [{ name: 'School visit invitation', channel: 'whatsapp', subject: null, body: 'Hello {first_name}, thank you for your interest in {business}. Would you like to visit or schedule a call about {service}?' }],
  'Health / Pharmacy': [{ name: 'Appointment reminder', channel: 'whatsapp', subject: null, body: 'Hello {first_name}, this is a reminder of your appointment with {business}. Please reply to confirm.' }],
};
export const startersFor = (industry?: string | null): S[] => [BASE[0], BASE[1], ...(EXTRA[industry || ''] || []), BASE[2], BASE[3]];
