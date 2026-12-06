import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCtx, access } from '@/lib/session';
import { themeStyle } from '@/lib/theme';
import Festive from '@/components/Festive';
import { featuresOf } from '@/lib/plans';
import AdBanner from '@/components/AdBanner';
import AppShell from '@/components/AppShell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, business } = await getCtx();
  if (profile.role === 'super_admin') redirect('/admin');
  const a = access(business); const owner = profile.role === 'owner'; const brand = featuresOf(business).branding;
  const links = [
    { href: '/app', label: 'Overview', icon: '🏠' }, { href: '/app/queue', label: 'Follow-ups', icon: '⏰' },
    { href: '/app/leads', label: business.lead_label || 'Leads', icon: '📥' }, { href: '/app/customers', label: business.customer_label || 'Customers', icon: '👥' },
    { href: '/app/invoices', label: 'Invoices', icon: '🧾' }, { href: '/app/share', label: 'Share', icon: '🔗' },
    ...(owner ? [{ href: '/app/team', label: 'Team', icon: '🧑‍🤝‍🧑' }, { href: '/app/settings', label: 'Settings', icon: '⚙️' }, { href: '/app/billing', label: 'Billing', icon: '💳' }] : []),
  ];
  return (
    <div style={themeStyle(brand ? business?.brand_color : null)}>
      <Festive scope="app" business={business} />
      <AppShell links={links} name={business?.name} logo={business?.logo_url}>
        {!a.canWrite
          ? <div className="banner bad">{a.label}. You can view your data but not add or change it. {owner ? <Link href="/app/billing">Choose a plan</Link> : 'Ask the account owner to renew.'}</div>
          : business.subscription_status === 'trialing' && a.daysLeft <= 7
            ? <div className="banner">{a.label}. {owner && <Link href="/app/billing">Choose a plan</Link>} to keep going.</div> : null}
        <AdBanner business={business} />
        <main className="wrap">{children}</main>
      </AppShell>
    </div>
  );
}
