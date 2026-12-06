import { supabaseAdmin } from './supabase/admin';
import type { CField } from './forms';

export const MAX_FILE = 4 * 1024 * 1024; // Vercel limits a whole request to about 4.5 MB
const OK = /^(application\/pdf|image\/(png|jpeg|webp)|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/;

export const parseFile = (v?: string) => { const m = /^file:(.+?)\|(.*)$/.exec(v || ''); return m ? { path: m[1], name: m[2] } : null; };

// Reads every custom answer; uploads files to the private "attachments" bucket.
export async function collectAll(f: FormData, fields: CField[], businessId: string) {
  const values: Record<string, string> = {}; let rejected = false; const db = supabaseAdmin();
  for (const c of fields) {
    if (c.type === 'file') {
      const file = f.get('cf_' + c.key) as File | null;
      if (!file || typeof file === 'string' || file.size === 0) continue;
      if (file.size > MAX_FILE || !OK.test(file.type)) { rejected = true; continue; }
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
      const path = `${businessId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await db.storage.from('attachments').upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
      if (error) rejected = true; else values[c.key] = `file:${path}|${file.name.slice(0, 80)}`;
    } else { const v = String(f.get('cf_' + c.key) || '').trim().slice(0, 500); if (v) values[c.key] = v; }
  }
  return { values, rejected };
}

// One-hour private links so only the business owner and staff can open attachments
export async function signAll(leads: any[], fields: CField[]) {
  const keys = fields.filter((c) => c.type === 'file').map((c) => c.key); const paths: string[] = [];
  for (const l of leads) for (const k of keys) { const p = parseFile(l.custom?.[k]); if (p) paths.push(p.path); }
  if (!paths.length) return {} as Record<string, string>;
  const { data } = await supabaseAdmin().storage.from('attachments').createSignedUrls(paths, 3600);
  const out: Record<string, string> = {}; (data ?? []).forEach((d: any) => { if (d.signedUrl) out[d.path] = d.signedUrl; }); return out;
}
