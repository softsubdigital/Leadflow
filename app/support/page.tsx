import Link from 'next/link';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP, COMPANY } from '@/lib/site';

export const metadata = { title: 'Support' };

export default function Support() {
  return (
    <main className="wrap legal">
      <h1>Support</h1>
      <p className="muted">We are here to help you get the most from LeadFlow.</p>
      <div className="card"><h3>Contact us</h3>
        <p>Email: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
        {SUPPORT_WHATSAPP ? <p><a className="btn wa" href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent('Hello LeadFlow support, I need help with ')}`} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a></p> : null}
        <p className="muted small">When you write, please include your business name and the email you sign in with. Never send your password.</p></div>
      <div className="card"><h3>Quick answers</h3>
        <p><b>I forgot my password.</b><br />On the sign-in page, tap “Forgot password?” and follow the email we send you.</p>
        <p><b>I did not get my confirmation code.</b><br />Check your spam folder, then use “send a new code” on the sign-up page.</p>
        <p><b>My payment went through but my plan did not change.</b><br />Open Billing and paste your Paystack reference into the “Paid but your status did not change?” box.</p>
        <p><b>How do I invite my team?</b><br />Go to Team and send an invitation to their email address.</p>
        <p><b>How do I change my logo and colours?</b><br />Go to Settings, then Business &amp; look.</p></div>
      <p className="muted small">LeadFlow is a product of {COMPANY}. <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link></p>
    </main>
  );
}
