// Turns 0803... or +234803... into a WhatsApp chat link
export function waLink(num?: string | null, text = '') {
  let n = String(num || '').replace(/\D/g, '');
  if (!n) return '';
  if (n.startsWith('0')) n = '234' + n.slice(1);
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
export const telLink = (num?: string | null) => (num ? `tel:${String(num).replace(/[^\d+]/g, '')}` : '');
export const SOURCES = ['Walk-in', 'Phone call', 'WhatsApp', 'Instagram', 'Facebook', 'Referral', 'Website', 'Other'];
export const INDUSTRIES = ['Agriculture', 'Retail / Supermarket', 'Real estate', 'Construction', 'Technology / Software', 'Education / School', 'Health / Pharmacy', 'Beauty / Fashion', 'Food / Restaurant', 'Logistics / Transport', 'Finance / Cooperative', 'Professional services', 'Other'];
export const listOf = (s?: string | null) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

export const SRC_LABEL: Record<string, string> = { whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', twitter: 'X (Twitter)', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'Email', sms: 'SMS', qr: 'QR code' };
export function originOf(h: Headers) {
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
