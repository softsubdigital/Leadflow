import { SUPPORT_EMAIL, COMPANY, UPDATED } from '@/lib/site';

export const metadata = { title: 'Terms of Service' };

export default function Terms() {
  return (
    <main className="wrap legal">
      <h1>Terms of Service</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>These terms are an agreement between you and {COMPANY} (“we”, “us”) about your use of LeadFlow. By creating an account or using LeadFlow, you agree to them.</p>
      <h3>1. What LeadFlow is</h3><p>LeadFlow is an online tool that helps businesses collect enquiries, manage leads and customers, follow up, send invoices and work with a team.</p>
      <h3>2. Your account</h3><p>You must give accurate information and keep your password private. You are responsible for everything done under your account, including by team members you invite. You must be at least 18 years old.</p>
      <h3>3. Free trial and plans</h3><p>New accounts get a free trial. The trial has limits, such as a cap on the number of leads. After the trial you need a paid plan to keep adding or editing information. The plans, prices and features are shown on the pricing and billing pages and may change, but a change will not affect a period you have already paid for.</p>
      <h3>4. Payments</h3><p>Payments are processed by Paystack. You may see {COMPANY} on the Paystack payment page, because we operate LeadFlow. We never see or store your card details. If auto-renew is on, we charge your saved card shortly before your plan ends, and you can turn auto-renew off in Billing at any time.</p>
      <h3>5. Your data</h3><p>You own the information you put into LeadFlow. You give us permission to store and process it to run the service. You are responsible for having the right to hold and contact the people in your lists, and for following the laws that apply to you, including laws on data protection and on sending messages and emails.</p>
      <h3>6. Acceptable use</h3><p>Do not use LeadFlow to break the law, send spam, harass people, share harmful or fraudulent content, try to access other accounts, or disrupt the service. We may suspend or close accounts that do.</p>
      <h3>7. Availability</h3><p>We work to keep LeadFlow running and your data safe, but we do not promise the service will always be uninterrupted or error-free. We may change or improve features over time.</p>
      <h3>8. Our responsibility</h3><p>LeadFlow is provided “as is”. To the extent the law allows, we are not liable for lost profits, lost business or indirect losses, and our total responsibility for any claim is limited to the amount you paid us in the three months before it.</p>
      <h3>9. Cancelling and refunds</h3><p>You can stop using LeadFlow at any time and turn off auto-renew. Plans are paid in advance. If a payment went wrong or you were charged by mistake, contact support and we will look into it.</p>
      <h3>10. Changes to these terms</h3><p>We may update these terms. If the changes are important, we will tell you in the app or by email. Using LeadFlow after a change means you accept it.</p>
      <h3>11. Law and contact</h3><p>These terms are governed by the laws of the Federal Republic of Nigeria. Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
    </main>
  );
}
