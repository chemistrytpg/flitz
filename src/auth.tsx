import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cloudEnabled, sb } from './services/supabase';
import type { Me } from './types';

interface Auth {
  cloud: boolean; loading: boolean; me: Me | null; notice: string | null; recovery: boolean;
  signIn(email: string, pw: string): Promise<string | null>;
  signUp(email: string, pw: string, username: string): Promise<{ error?: string; info?: string }>;
  resetPassword(email: string): Promise<string | null>;
  updatePassword(password: string): Promise<string | null>;
  deleteAccount(): Promise<string | null>;
  signOut(): Promise<void>;
  notify(text: string): void;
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
  const [recovery, setRecovery] = useState(false);
  const recoveryRef = useRef(false);
  const loadMe = async (id: string) => {
    let { data } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
    if (!data) { await sb.auth.signOut(); setNotice('Für dieses Konto gibt es noch kein Profil in der Datenbank.'); setMe(null); return; }
    if (data.banned) {
      await sb.rpc('refresh_ban'); // läuft die Sperre nur zeitlich begrenzt, wird sie hier aufgehoben
      const again = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
      if (again.data) data = again.data;
    }
    if (data.banned) {
      const info = await sb.rpc('my_ban_info');
      const b = ((info.data ?? []) as { reason: string | null; ban_until: string | null }[])[0];
      await sb.auth.signOut();
      setNotice(`Dein Konto ist ${b?.ban_until ? `bis ${new Date(b.ban_until).toLocaleString('de-DE')}` : 'dauerhaft'} gesperrt.${b?.reason ? ` Grund: ${b.reason}` : ''}`);
      setMe(null); return;
    }
    setMe({ id: data.id, username: data.username, displayName: data.display_name || data.username, emoji: data.emoji, avatarUrl: data.avatar_url ?? null, avatarConfig: data.avatar_config ?? null, role: data.role, banned: false, score: data.score });
  };
  useEffect(() => {
    if (!cloudEnabled) return;
    const recoveryLink = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('type') === 'recovery';
    if (recoveryLink) { recoveryRef.current = true; setRecovery(true); }
    sb.auth.getSession().then(({ data }) => (data.session && !recoveryRef.current ? loadMe(data.session.user.id) : Promise.resolve()).finally(() => setLoading(false)));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') { recoveryRef.current = true; setRecovery(true); setMe(null); }
      else if (session && !recoveryRef.current) setTimeout(() => loadMe(session.user.id), 0);
      else if (!session) { setMe(null); if (event === 'SIGNED_OUT') { recoveryRef.current = false; setRecovery(false); } }
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  const value: Auth = {
    cloud: cloudEnabled, loading, me, notice, recovery,
    signIn: async (email, pw) => { setNotice(null); const { error } = await sb.auth.signInWithPassword({ email, password: pw }); return error ? de(error.message) : null; },
    signUp: async (email, pw, username) => {
      const u = username.trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,20}$/.test(u)) return { error: 'Benutzername: 3–20 Zeichen, nur a–z, 0–9, _ und .' };
      if (pw.length < 8) return { error: 'Das Passwort braucht mindestens 8 Zeichen.' };
      const { data: free, error: checkError } = await sb.rpc('username_available', { u });
      if (checkError) return { error: checkError.message };
      if (free === false) return { error: 'Dieser Benutzername ist schon vergeben.' };
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { username: u }, emailRedirectTo: `${window.location.origin}${window.location.pathname}` } });
      if (error) return { error: de(error.message) };
      return data.session ? {} : { info: 'Fast geschafft: Bestätige deine E-Mail und melde dich danach an.' };
    },
    resetPassword: async email => {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}${window.location.pathname}` });
      return error ? de(error.message) : null;
    },
    updatePassword: async password => {
      if (password.length < 8) return 'Das Passwort braucht mindestens 8 Zeichen.';
      const { error } = await sb.auth.updateUser({ password });
      if (!error) { recoveryRef.current = false; setRecovery(false); const userId = (await sb.auth.getUser()).data.user?.id; if (userId) await loadMe(userId); }
      return error ? de(error.message) : null;
    },
    deleteAccount: async () => {
      const { error } = await sb.functions.invoke('delete-account', { body: { confirm: 'DELETE' } });
      if (error) { const fb = await sb.rpc('delete_my_account'); if (fb.error) return de(error.message); }
      await sb.auth.signOut(); setMe(null); return null;
    },
    notify: (t: string) => setNotice(t),
    signOut: async () => { await sb.auth.signOut(); setMe(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
