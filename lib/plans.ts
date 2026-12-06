// Edit prices here. Annual = 10 months (2 months free).
export type Tier = 'starter' | 'business' | 'pro';

export const TIERS: Record<Tier, {
  label: string; monthly: number; annual: number; users: number; questions: number;
  invoices: boolean; templates: boolean; msgTemplates: number; autoreply: boolean; branding: boolean; digest: boolean; files: boolean; hourly: boolean; highlights: string[];
}> = {
  starter: { label: 'Starter', monthly: 5000, annual: 50000, users: 1, questions: 3, invoices: false, templates: false, msgTemplates: 3, autoreply: false, branding: false, digest: false, files: false, hourly: false,
    highlights: ['Unlimited leads and customers', 'Enquiry form, WhatsApp buttons, share links and QR code', 'CSV export', 'Follow-Up Queue and “Money on the table” report', 'Your logo on your form', '1 user, up to 3 custom form questions and 3 saved message templates'] },
  business: { label: 'Business', monthly: 12000, annual: 120000, users: 5, questions: 99, invoices: true, templates: true, msgTemplates: 99, autoreply: true, branding: true, digest: true, files: false, hourly: false,
    highlights: ['Everything in Starter', 'Up to 5 team members with lead assignment', 'Invoices you send on WhatsApp', 'Industry templates and your brand colour', 'Unlimited custom questions and message templates', 'Auto-reply email to new enquiries and a daily follow-up email'] },
  pro: { label: 'Pro', monthly: 25000, annual: 250000, users: 15, questions: 99, invoices: true, templates: true, msgTemplates: 99, autoreply: true, branding: true, digest: true, files: true, hourly: true,
    highlights: ['Everything in Business', 'File uploads (CVs, passports, documents)', 'Hourly "no reply yet" alerts', 'Up to 15 team members', 'Priority support'] },
};

export const PLANS: Record<string, { label: string; amountNaira: number; days: number; note: string; tier: Tier }> = {};
(Object.keys(TIERS) as Tier[]).forEach((t) => {
  PLANS[`${t}_monthly`] = { label: `${TIERS[t].label} monthly`, amountNaira: TIERS[t].monthly, days: 30, note: 'Billed monthly', tier: t };
  PLANS[`${t}_annual`] = { label: `${TIERS[t].label} yearly`, amountNaira: TIERS[t].annual, days: 365, note: '2 months free', tier: t };
});

// Trials (and plans an admin grants by hand) get Business features
export const tierOf = (b: any): Tier => (b?.subscription_status === 'trialing' ? 'business' : PLANS[b?.plan]?.tier || 'business');
export const featuresOf = (b: any) => TIERS[tierOf(b)];

export const MATRIX: [string, string, string, string][] = [
  ['Leads and customers', 'Unlimited', 'Unlimited', 'Unlimited'],
  ['Enquiry form, WhatsApp, share links, QR code', '✔', '✔', '✔'],
  ['Team members', '1', '5', '15'],
  ['Custom form questions', '3', 'Unlimited', 'Unlimited'],
  ['Saved message templates (email and WhatsApp)', '3', 'Unlimited', 'Unlimited'],
  ['Auto-reply email to new enquiries', '—', '✔', '✔'],
  ['Industry templates', '—', '✔', '✔'],
  ['Follow-Up Queue and “Money on the table”', '✔', '✔', '✔'],
  ['Your logo on your form', '✔', '✔', '✔'],
  ['Brand colour', '—', '✔', '✔'],
  ['Invoices on WhatsApp', '—', '✔', '✔'],
  ['Daily follow-up email', '—', '✔', '✔'],
  ['File uploads (CVs, passports)', '—', '—', '✔'],
  ['Hourly "no reply yet" alerts', '—', '—', '✔'],
];

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
