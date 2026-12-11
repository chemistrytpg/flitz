import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { cloudEnabled, sb } from './services/supabase';
import type { Me } from './types';

interface Auth {
  cloud: boolean; loading: boolean; me: Me | null; notice: string | null;
  signIn(email: string, pw: string): Promise<string | null>;
  signUp(email: string, pw: string, username: string): Promise<{ error?: string; info?: string }>;
  signOut(): Promise<void>;
}
const Ctx = createContext<Auth | null>(null);
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('AuthProvider fehlt'); return c; };
const de = (m: string) =>
  /invalid login/i.test(m) ? 'E-Mail oder Passwort falsch.' : /already registered/i.test(m) ? 'Diese E-Mail ist schon registriert.'
  : /not confirmed/i.test(m) ? 'Bitte bestätige zuerst deine E-Mail.' : /rate limit/i.test(m) ? 'Zu viele Versuche. Bitte warte kurz.' : m;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(cloudEnabled);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMe = async (id: string) => {
    const { data } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
    if (!data) { await sb.auth.signOut(); setNotice('Für dieses Konto gibt es noch kein Profil in der Datenbank. Führe das Reparatur-SQL aus oder registriere dich mit einer neuen E-Mail.'); setMe(null); return; }
    if (data.banned) { await sb.auth.signOut(); setNotice('Dein Konto wurde gesperrt.'); setMe(null); return; }
    setMe({ id: data.id, username: data.username, displayName: data.display_name || data.username, emoji: data.emoji, role: data.role, banned: false, score: data.score });
  };
  useEffect(() => {
    if (!cloudEnabled) return;
    sb.auth.getSession().then(({ data }) => (data.session ? loadMe(data.session.user.id) : Promise.resolve()).finally(() => setLoading(false)));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => { if (session) setTimeout(() => loadMe(session.user.id), 0); else setMe(null); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value: Auth = {
    cloud: cloudEnabled, loading, me, notice,
    signIn: async (email, pw) => { setNotice(null); const { error } = await sb.auth.signInWithPassword({ email, password: pw }); return error ? de(error.message) : null; },
    signUp: async (email, pw, username) => {
      const u = username.trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,20}$/.test(u)) return { error: 'Benutzername: 3–20 Zeichen, nur a–z, 0–9, _ und .' };
      if (pw.length < 8) return { error: 'Das Passwort braucht mindestens 8 Zeichen.' };
      const { data: free } = await sb.rpc('username_available', { u });
      if (free === false) return { error: 'Dieser Benutzername ist schon vergeben.' };
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { username: u } } });
      if (error) return { error: de(error.message) };
      return data.session ? {} : { info: 'Fast geschafft: Bestätige deine E-Mail und melde dich danach an.' };
    },
    signOut: async () => { await sb.auth.signOut(); setMe(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
