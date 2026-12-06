import './globals.css';
import { Plus_Jakarta_Sans } from 'next/font/google';
import PoweredBy from '@/components/PoweredBy';
import SiteFooter from '@/components/SiteFooter';
const font = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap' });
const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://getleadflow.com.ng';
export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'LeadFlow: turn every enquiry into an opportunity', template: '%s | LeadFlow' },
  description: 'LeadFlow helps Nigerian businesses capture enquiries, follow up on WhatsApp, send invoices and turn leads into customers. Free for 30 days.',
  alternates: { canonical: '/' },
  openGraph: { title: 'LeadFlow: turn every enquiry into an opportunity', description: 'Capture enquiries, follow up on WhatsApp, send invoices and win more customers.', url: '/', siteName: 'LeadFlow', locale: 'en_NG', type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'LeadFlow' }] },
  twitter: { card: 'summary_large_image', title: 'LeadFlow', description: 'Turn every enquiry into an opportunity.', images: ['/og.png'] },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className={font.className}>{children}<SiteFooter /><PoweredBy /></body></html>);
}
