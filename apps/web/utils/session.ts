// Tab-scoped recovery only. A disabled or full storage area must not block editing.
export function restore<T>(name: string, fallback: T): T {
  try { return JSON.parse(sessionStorage.getItem('ttng.v2.' + name) ?? 'null') ?? fallback; }
  catch { return fallback; }
}
export function remember(name: string, value: unknown) {
  try { sessionStorage.setItem('ttng.v2.' + name, JSON.stringify(value)); }
  catch { /* editing remains available in memory */ }
}
