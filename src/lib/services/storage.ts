// Persistenzschicht. Für ein echtes Backend (z. B. Supabase) nur diese Funktionen ersetzen.
const P = 'flitz:v1:';
export const storage = {
  get<T>(key: string, fallback: T): T {
    try { const v = localStorage.getItem(P + key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
  },
  set(key: string, value: unknown): void {
    try { localStorage.setItem(P + key, JSON.stringify(value)); } catch { /* Speicher voll */ }
  },
  remove(key: string): void { try { localStorage.removeItem(P + key); } catch { /* ignore */ } },
};
