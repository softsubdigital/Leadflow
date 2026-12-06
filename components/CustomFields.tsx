import type { CField } from '@/lib/forms';

export default function CustomFields({ fields }: { fields: CField[] }) {
  return (<>{fields.map((c) => {
    const id = 'cf_' + c.key;
    return (
      <div key={c.key} style={c.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>
        <label htmlFor={id}>{c.label}{c.required ? ' *' : ''}</label>
        {c.type === 'select' ? <select id={id} name={id} required={c.required}><option value="">Choose…</option>{(c.options || []).map((o) => <option key={o}>{o}</option>)}</select>
          : c.type === 'yesno' ? <select id={id} name={id} required={c.required}><option value="">Choose…</option><option>Yes</option><option>No</option></select>
          : c.type === 'file' ? <><input id={id} name={id} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" required={c.required} /><span className="small muted">PDF, image or Word file, up to 4 MB</span></>
          : c.type === 'textarea' ? <textarea id={id} name={id} rows={3} required={c.required} />
          : <input id={id} name={id} type={c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text'} required={c.required} />}
      </div>);
  })}</>);
}
