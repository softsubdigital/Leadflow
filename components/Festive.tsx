import { resolveFestive } from '@/lib/season';
import FestiveClient from './FestiveClient';

export default async function Festive({ scope, business }: { scope: 'login' | 'app' | 'public'; business?: any }) {
  const cfg = await resolveFestive(scope, business);
  return cfg ? <FestiveClient {...cfg} /> : null;
}
