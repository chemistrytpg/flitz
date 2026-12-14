import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Zap } from 'lucide-react';
import { useAuth } from '../auth';
import { LegalModal, type Doc } from './Legal';

type Mode = 'in' | 'up' | 'forgot' | 'recovery';
export default function AuthScreen() {
  const { signIn, signUp, notice, resetPassword, updatePassword, recovery } = useAuth();
  const [mode, setMode] = useState<Mode>(recovery ? 'recovery' : 'in');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [user, setUser] = useState('');
  const [rules, setRules] = useState(false); const [busy, setBusy] = useState(false);
  const [legal, setLegal] = useState<Doc | null>(null);
  const lk = (d: Doc, t: string) => <button type="button" onClick={() => setLegal(d)} className="font-semibold text-violet-500 underline">{t}</button>;
  useEffect(() => { if (recovery) setMode('recovery'); }, [recovery]);
  const [msg, setMsg] = useState<{ t: 'err' | 'ok'; s: string } | null>(null);
  const shown = msg ?? (notice ? { t: 'err' as const, s: notice } : null);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setMsg(null); if (mode === 'up' && !rules) { setMsg({ t: 'err', s: 'Bitte bestätige Alter (16+) und Bedingungen.' }); return; }
    setBusy(true);
    try {
      if (mode === 'in') { const err = await signIn(email.trim(), pw); if (err) setMsg({ t: 'err', s: err }); }
      else if (mode === 'up') { const r = await signUp(email.trim(), pw, user); if (r.error) setMsg({ t: 'err', s: r.error }); else if (r.info) setMsg({ t: 'ok', s: r.info }); }
      else if (mode === 'forgot') { const err = await resetPassword(email.trim()); setMsg(err ? { t: 'err', s: err } : { t: 'ok', s: 'Wenn ein Konto zu dieser E-Mail existiert, wurde ein Link zum Zurücksetzen versendet.' }); }
      else { const err = await updatePassword(pw); if (err) setMsg({ t: 'err', s: err }); else setMsg({ t: 'ok', s: 'Passwort aktualisiert. Du bist angemeldet.' }); }
    } catch { setMsg({ t: 'err', s: 'Keine Verbindung zum Server. Prüfe die Supabase-Einstellungen.' }); }
    setBusy(false);
  };
  const input = 'w-full rounded-2xl border border-white/10 bg-white/90 px-4 py-3 text-[15px] text-neutral-900 shadow-sm outline-none transition focus:ring-2 focus:ring-violet-500';
  const title = mode === 'in' ? 'Willkommen zurück' : mode === 'up' ? 'Konto erstellen' : mode === 'forgot' ? 'Passwort zurücksetzen' : 'Neues Passwort';
  return <div className="auth-shell flex min-h-full w-full items-center justify-center p-4 md:p-8">
    <div className="auth-card relative mx-auto flex min-h-[min(760px,94dvh)] w-full max-w-[440px] flex-col overflow-hidden rounded-[36px] p-7 shadow-2xl md:p-9">
      <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="relative mb-10 mt-auto flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-xl shadow-violet-500/25"><Zap className="h-8 w-8 fill-current" /></div>
        <h1 className="text-4xl font-black tracking-tight">Flitz<span className="text-violet-400">.</span></h1>
        <p className="text-sm text-[var(--muted)]">Momente teilen. Echt verbunden bleiben.</p>
      </div>
      <div className="relative mb-5">
        {mode !== 'in' && mode !== 'up' && <button type="button" onClick={() => { setMode('in'); setMsg(null); }} className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--muted)]"><ArrowLeft size={16}/> Zur Anmeldung</button>}
        <h2 className="text-2xl font-extrabold">{title}</h2><p className="mt-1 text-sm text-[var(--muted)]">{mode === 'forgot' ? 'Wir senden dir einen sicheren Link per E-Mail.' : mode === 'recovery' ? 'Wähle ein neues, sicheres Passwort.' : 'Melde dich an und bleib mit Freunden in Kontakt.'}</p>
      </div>
      <form onSubmit={submit} className="relative space-y-3">
        {(mode === 'in' || mode === 'up') && <div className="mb-2 flex rounded-2xl bg-black/5 p-1 dark:bg-white/5">{(['in','up'] as const).map(m => <button type="button" key={m} onClick={() => { setMode(m); setMsg(null); }} className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition ${mode === m ? 'bg-violet-500 text-white shadow-md' : 'text-[var(--muted)]'}`}>{m === 'in' ? 'Anmelden' : 'Registrieren'}</button>)}</div>}
        {mode === 'up' && <input className={input} placeholder="Benutzername" autoCapitalize="none" autoComplete="username" value={user} onChange={e => setUser(e.target.value)} required />}
        {mode !== 'recovery' && <input className={input} type="email" placeholder="E-Mail-Adresse" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />}
        {(mode === 'in' || mode === 'up' || mode === 'recovery') && <input className={input} type="password" placeholder={mode === 'in' ? 'Passwort' : 'Passwort (mind. 8 Zeichen)'} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} minLength={8} required />}
        {mode === 'up' && <label className="flex items-start gap-2 text-xs leading-relaxed text-[var(--muted)]"><input type="checkbox" checked={rules} onChange={e => setRules(e.target.checked)} className="mt-0.5 accent-violet-500"/><span>Ich bin mindestens 16 Jahre alt und stimme den {lk('bedingungen', 'Nutzungsbedingungen')} und der {lk('datenschutz', 'Datenschutzerklärung')} zu. Mobbing, Belästigung und rechtswidrige Inhalte sind verboten.</span></label>}
        {shown && <p role="status" className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${shown.t === 'err' ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-600'}`}>{shown.s}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3.5 font-extrabold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 active:scale-[.99] disabled:opacity-50">{mode === 'forgot' && <KeyRound size={17} />}{busy ? 'Bitte warten …' : mode === 'in' ? 'Einloggen' : mode === 'up' ? 'Konto erstellen' : mode === 'forgot' ? 'Reset-Link senden' : 'Passwort speichern'}</button>
      </form>
      {mode === 'in' && <button onClick={() => { setMode('forgot'); setMsg(null); }} className="relative mt-4 text-center text-sm font-semibold text-violet-500 hover:underline">Passwort vergessen?</button>}
      <div className="mt-auto pt-10 text-center text-xs text-[var(--muted)]">Flitz · Private Moments, better together.<nav className="mt-2 flex justify-center gap-3">{lk('datenschutz', 'Datenschutz')}{lk('bedingungen', 'Bedingungen')}{lk('impressum', 'Impressum')}</nav></div>
      {legal && <LegalModal initial={legal} onClose={() => setLegal(null)} />}
    </div>
  </div>;
}
