export function parseYmdLocal(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function ymdFromDateLocal(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
}

export function ymdAddDays(ymd: string, deltaDays: number): string {
  const d = parseYmdLocal(ymd);
  d.setDate(d.getDate() + deltaDays);
  return ymdFromDateLocal(d);
}

export function countNights(startYmd: string, endYmd: string): number {
  const s = parseYmdLocal(startYmd);
  const e = parseYmdLocal(endYmd);
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000);
  return Math.max(0, diff);
}

export function formatYmdShort(ymd: string): string {
  return parseYmdLocal(ymd).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
