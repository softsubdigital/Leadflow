import { fill } from '@/lib/templates';
import { waLink } from '@/lib/util';

// A small "Templates" menu: each saved template opens WhatsApp or the person's email app, already filled in
export default function TemplateMenu({ lead, business, templates }: { lead: any; business: any; templates: any[] }) {
  if (!templates.length) return null;
  const num = lead.whatsapp || lead.phone;
  return (
    <details className="tpl"><summary className="btn ghost sm">Templates</summary>
      <div className="tplbox">{templates.map((t) => {
        const body = fill(t.body, lead, business);
        if (t.channel === 'whatsapp') return num ? <a key={t.id} href={waLink(num, body)} target="_blank" rel="noopener noreferrer">💬 {t.name}</a> : <span key={t.id} className="muted small">💬 {t.name} (no number)</span>;
        return lead.email ? <a key={t.id} href={`mailto:${lead.email}?subject=${encodeURIComponent(fill(t.subject || '', lead, business))}&body=${encodeURIComponent(body)}`}>✉️ {t.name}</a> : <span key={t.id} className="muted small">✉️ {t.name} (no email)</span>;
      })}</div></details>
  );
}
