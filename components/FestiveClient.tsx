'use client';
import { useEffect, useState } from 'react';

type P = { effect: string; emoji?: string; greeting?: string; color?: string };

export default function FestiveClient({ effect, emoji = '✨', greeting, color = '#c0392b' }: P) {
  const [parts, setParts] = useState<any[]>([]); const [open, setOpen] = useState(true);
  useEffect(() => {
    try { if (sessionStorage.getItem('fest_bar') === '0') setOpen(false); } catch {}
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const n = window.innerWidth < 600 ? 16 : 32;
    setParts(Array.from({ length: n }, () => ({ left: Math.random() * 100, top: Math.random() * 100, delay: Math.random() * 8, dur: 7 + Math.random() * 8, size: 11 + Math.random() * 14, dx: Math.random() * 80 - 40, h: Math.floor(Math.random() * 360) })));
  }, []);
  const rain = effect === 'snow' || effect === 'confetti' || effect === 'emoji'; const stars = effect === 'sparkle';
  return (
    <>
      {rain && <div className="fest-layer" aria-hidden="true">{parts.map((p, i) => <span key={i} className={`fest-p fest-${effect}`} style={{ left: p.left + '%', animationDelay: p.delay + 's', animationDuration: p.dur + 's', fontSize: p.size + 'px', ['--dx' as any]: p.dx + 'px', ['--h' as any]: p.h }}>{effect === 'snow' ? '❄' : effect === 'emoji' ? emoji : ''}</span>)}</div>}
      {stars && <div className="fest-layer" aria-hidden="true">{parts.map((p, i) => <span key={i} className="fest-p fest-sparkle" style={{ left: p.left + '%', top: p.top + '%', animationDelay: p.delay + 's', fontSize: p.size + 'px' }}>✦</span>)}</div>}
      {effect === 'lights' && <div className="fest-lights" aria-hidden="true">{Array.from({ length: 26 }).map((_, i) => <i key={i} style={{ animationDelay: (i % 6) * 0.3 + 's', background: ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db'][i % 4] }} />)}</div>}
      {greeting && open && (
        <div className="fest-bar" style={{ background: color }}>{effect === 'emoji' || effect === 'none' ? emoji + ' ' : ''}{greeting}
          <button type="button" aria-label="Close greeting" onClick={() => { setOpen(false); try { sessionStorage.setItem('fest_bar', '0'); } catch {} }}>×</button></div>)}
    </>
  );
}
