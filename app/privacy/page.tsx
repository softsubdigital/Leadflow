import { SUPPORT_EMAIL, COMPANY, UPDATED } from '@/lib/site';

export const metadata = { title: 'Privacy Policy' };

export default function Privacy() {
  return (
    <main className="wrap legal">
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>This policy explains how {COMPANY} (“we”, “us”) handles information when you use LeadFlow.</p>
      <h3>1. What we collect</h3>
      <p><b>About you:</b> your name, email address, business details and sign-in information. <b>What you add:</b> leads, customers, notes, invoices, files you upload and messages templates. <b>Payments:</b> a payment reference and amount from Paystack. Card details are handled by Paystack and are never stored by us. <b>Technical:</b> basic information needed to keep you signed in and keep the service secure.</p>
      <h3>2. How we use it</h3><p>To run LeadFlow, sign you in, process payments, send you receipts, reminders and service emails, give support, keep the service safe and improve it.</p>
      <h3>3. Your customers’ information</h3><p>Businesses decide what information about their own leads and customers goes into LeadFlow. For that information, the business is in charge of how it is used, and we only store and process it on the business’s behalf to provide the service. If you are a customer of a business using LeadFlow and want to see or remove your information, please contact that business first.</p>
      <h3>4. Who we share it with</h3><p>We do not sell your information. We use trusted providers to run LeadFlow, such as providers for database and file storage, hosting, email delivery and payments (Paystack). They may only use the information to provide their service to us. We may also share information if the law requires it.</p>
      <h3>5. Cookies</h3><p>We use essential cookies to keep you signed in. We do not use them for advertising.</p>
      <h3>6. Keeping information</h3><p>We keep your information while your account is active and for a reasonable time afterwards for records, security and legal reasons. You can ask us to delete your account and data.</p>
      <h3>7. Security</h3><p>We use sensible technical and organisational measures to protect information, including private storage for uploaded files and access controls between businesses. No system is completely risk-free.</p>
      <h3>8. Your rights</h3><p>You can ask to see, correct or delete your information, or to object to how it is used, as allowed by the data protection laws that apply to you. Contact us at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
      <h3>9. Children</h3><p>LeadFlow is for businesses and is not meant for people under 18.</p>
      <h3>10. Changes</h3><p>We may update this policy and will show the date above. If a change is important, we will tell you.</p>
    </main>
  );
}
