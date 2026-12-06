'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type L = { href: string; label: string; icon: string };

// Side menu on computers; a three-line button opens it on phones
export default function AppShell({ links, name, logo, children }: { links: L[]; name: string; logo?: string | null; children: React.ReactNode }) {
  const path = usePathname() || ''; const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  const on = (h: string) => (h === '/app' ? path === '/app' : path === h || path.startsWith(h + '/'));
  const brand = <span className="sbrand">{logo ? <img className="lg" src={logo} alt="" /> : <span className="sdot" />}<b>{name}</b></span>;
  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><span /><span /><span /></button>{brand}
      </header>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side${open ? ' open' : ''}`} aria-label="Main menu">
        <div className="sbrandrow">{brand}<button type="button" className="sclose" aria-label="Close menu" onClick={() => setOpen(false)}>×</button></div>
        <nav>{links.map((l) => <Link key={l.href} href={l.href} className={on(l.href) ? 'on' : ''}><span aria-hidden="true">{l.icon}</span>{l.label}</Link>)}</nav>
        <form action="/api/signout" method="post" className="push"><button className="ghost" style={{ width: '100%' }}>Sign out</button></form>
      </aside>
      <div className="main">{children}</div>
    </div>
  );
}
