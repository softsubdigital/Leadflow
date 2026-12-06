import Festive from '@/components/Festive';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (<><Festive scope="login" />{children}</>);
}
