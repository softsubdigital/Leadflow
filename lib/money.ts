export const OPEN = ['new', 'contacted', 'qualified'];
export const span = (ms: number) => (ms < 3600000 ? Math.max(1, Math.round(ms / 60000)) + ' min' : ms < 86400000 ? Math.round(ms / 3600000) + ' h' : Math.round(ms / 86400000) + ' days');

// "Money on the table": value still sitting in open leads, and how many are being ignored
export function moneyStats(leads: any[]) {
  const today = new Date().toISOString().slice(0, 10);
  const open = leads.filter((l) => OPEN.includes(l.status));
  return {
    openCount: open.length,
    openValue: open.reduce((n, l) => n + Number(l.value || 0), 0),
    never: open.filter((l) => l.status === 'new' && !l.first_contacted_at).length,
    due: open.filter((l) => l.follow_up_date && l.follow_up_date <= today).length,
  };
}
