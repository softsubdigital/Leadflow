export default function robots() {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'https://getleadflow.com.ng';
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/app', '/admin', '/api', '/i/', '/auth'] }], sitemap: `${base}/sitemap.xml` };
}
