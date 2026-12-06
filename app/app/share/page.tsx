import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { getCtx } from '@/lib/session';
import { originOf, waLink } from '@/lib/util';
import CopyButton from '@/components/CopyButton';

export default async function Share() {
  const { business } = await getCtx();
  const base = `${originOf(headers())}/e/${business.slug}`;
  const L = (src: string) => `${base}?src=${src}`;
  const msg = `Hi! Tell us what you need from ${business.name} and we will reply quickly:`;
  const enc = encodeURIComponent;
  const qr = await QRCode.toDataURL(L('qr'), { margin: 1, width: 400 });
  const share: [string, string][] = [
    ['WhatsApp', `https://wa.me/?text=${enc(msg + ' ' + L('whatsapp'))}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(L('facebook'))}`],
    ['X (Twitter)', `https://twitter.com/intent/tweet?text=${enc(msg)}&url=${enc(L('twitter'))}`],
    ['Telegram', `https://t.me/share/url?url=${enc(L('telegram'))}&text=${enc(msg)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(L('linkedin'))}`],
    ['Email', `mailto:?subject=${enc('Get in touch with ' + business.name)}&body=${enc(msg + ' ' + L('email'))}`],
    ['SMS', `sms:?&body=${enc(msg + ' ' + L('sms'))}`],
  ];
  return (
    <>
      <h2>Share and collect enquiries</h2>
      <p className="muted">Every link below opens your enquiry form. Each one is tagged, so on the {business.lead_label || 'Leads'} page you can see whether a person came from WhatsApp, Facebook, Instagram or your QR code.</p>
      <div className="card"><h3>Your enquiry link</h3><p style={{ wordBreak: 'break-all' }}><a href={base} target="_blank">{base}</a></p><CopyButton text={base} /></div>

      <div className="card"><h3>Share on social media</h3>
        <div className="acts" style={{ justifyContent: 'flex-start' }}>{share.map(([n, u]) => <a key={n} className={n === 'WhatsApp' ? 'btn wa sm' : 'btn ghost sm'} href={u} target="_blank">{n}</a>)}</div>
        <p className="sec">Instagram and TikTok</p>
        <p className="muted small">These apps do not allow sharing from a button. Copy the link and paste it in your bio, stories or posts.</p>
        <div className="acts" style={{ justifyContent: 'flex-start' }}><CopyButton text={L('instagram')} label="Copy Instagram link" /><CopyButton text={L('tiktok')} label="Copy TikTok link" /></div></div>

      <div className="card"><h3>QR code</h3><p className="muted small">Print it on flyers, receipts, your shop door or your vehicle. People scan it and fill your form.</p>
        <img className="qr" src={qr} alt="QR code for your enquiry form" /></div>

      {(business.whatsapp || business.phone) && <div className="card"><h3>Your WhatsApp chat link</h3><p className="muted small">People can message you directly. Put it on your posters and Facebook page.</p>
        <p style={{ wordBreak: 'break-all' }}>{waLink(business.whatsapp || business.phone, 'Hello, I want to enquire')}</p><CopyButton text={waLink(business.whatsapp || business.phone, 'Hello, I want to enquire')} /></div>}
    </>
  );
}
