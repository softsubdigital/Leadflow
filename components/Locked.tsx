import Link from 'next/link';
import { TIERS, naira, type Tier } from '@/lib/plans';

export default function Locked({ feature, need, owner, text }: { feature: string; need: Tier; owner: boolean; text: string }) {
  return (
    <div className="card paynote"><h3>🔒 {feature}</h3>
      <p>{text} It comes with the <b>{TIERS[need].label}</b> plan ({naira(TIERS[need].monthly)} a month).</p>
      {owner ? <Link className="btn" href="/app/billing">Upgrade to unlock</Link> : <p className="muted small">Ask the account owner to upgrade.</p>}
    </div>
  );
}
