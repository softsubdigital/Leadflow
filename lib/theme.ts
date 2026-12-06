const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * (1 + amt)))).toString(16).padStart(2, '0')).join('');
};
export const validColor = (c?: string | null) => (/^#[0-9a-f]{6}$/i.test(c || '') ? (c as string) : '#0e7c86');
export function themeStyle(color?: string | null): any {
  const c = validColor(color);
  return { '--brand': c, '--brand-d': shade(c, -0.32) };
}
