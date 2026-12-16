/** Convierte "AAAA-MM-DD HH:MM:SS" (SQLite, hora local) en "DD/MM/AAAA · HH:MM". */
export function formatDateTime(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value);
  if (!m) return value;
  return `${m[3]}/${m[2]}/${m[1]} · ${m[4]}:${m[5]}`;
}
