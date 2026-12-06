// Contact details shown on every page. Set the two NEXT_PUBLIC_ variables in your hosting settings (and .env.local).
export const COMPANY = 'Bolgreen Ventures';
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'softsubdigital@yahoo.com';
export const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '2349126459668').replace(/\D/g, ''); // e.g. 2348012345678
export const UPDATED = '30 November 2026';
