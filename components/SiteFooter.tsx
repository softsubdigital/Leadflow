import Link from 'next/link';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '@/lib/site';

export default function SiteFooter() {
  return (
    <footer className="sitefoot">
      <div><Link href="/support">Support</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link></div>
      <div>Need help? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>{SUPPORT_WHATSAPP ? <> · <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a></> : null}</div>
      <div>© 2026 LeadFlow</div>
    </footer>
  );
}
