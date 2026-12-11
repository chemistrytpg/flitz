import { useState, type FormEvent } from 'react';
import { Zap } from 'lucide-react';
import { useAuth } from '../auth';

export default function AuthScreen() {
  const { signIn, signUp, notice } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [user, setUser] = useState('');
  const [rules, setRules] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: 'err' | 'ok'; s: string } | null>(null);
  const shown = msg ?? (notice ? { t: 'err' as const, s: notice } : null);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (mode === 'up' && !rules) { setMsg({ t: 'err', s: 'Bitte stimme den Community-Regeln zu.' }); return; }
    setBusy(true);
    try {
    if (mode === 'in') { const err = await signIn(email.trim(), pw); if (err) setMsg({ t: 'err', s: err }); }
    else { const r = await signUp(email.trim(), pw, user); if (r.error) setMsg({ t: 'err', s: r.error }); else if (r.info) setMsg({ t: 'ok', s: r.info }); }
    } catch { setMsg({ t: 'err', s: 'Keine Verbindung zum Server. Prüfe die Supabase-Einstellungen.' }); }
    setBusy(false);
  };
  const input = 'w-full rounded-2xl bg-white px-4 py-3 text-[15px] shadow-sm outline-none ring-2 ring-transparent focus:ring-neutral-900';
  return (
    <div className="h-full w-full md:flex md:items-center md:justify-center md:p-6">
      <div className="relative mx-auto flex h-full w-full flex-col overflow-y-auto bg-snap px-7 py-10 md:h-[min(860px,100%)] md:w-[420px] md:rounded-[44px] md:border-[10px] md:border-neutral-900 md:shadow-2xl">
        <div className="mb-8 mt-auto flex flex-col items-center gap-2">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-neutral-900 text-snap shadow-lg"><Zap className="h-10 w-10 fill-current" /></div>
          <h1 className="text-4xl font-black tracking-tight">Flitz</h1>
          <p className="text-sm font-semibold text-neutral-700">Teile Momente, die verschwinden.</p>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div className="mb-1 flex rounded-full bg-black/10 p-1">
            {(['in', 'up'] as const).map(m => (
              <button type="button" key={m} onClick={() => { setMode(m); setMsg(null); }} className={`flex-1 rounded-full py-2 text-sm font-extrabold transition ${mode === m ? 'bg-neutral-900 text-snap' : ''}`}>{m === 'in' ? 'Anmelden' : 'Registrieren'}</button>
            ))}
          </div>
          {mode === 'up' && <input className={input} placeholder="Benutzername" autoCapitalize="none" autoComplete="username" value={user} onChange={e => setUser(e.target.value)} required />}
          <input className={input} type="email" placeholder="E-Mail" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input className={input} type="password" placeholder="Passwort (mind. 8 Zeichen)" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} required />
          {mode === 'up' && (
            <label className="flex items-start gap-2 text-xs font-semibold text-neutral-800">
              <input type="checkbox" checked={rules} onChange={e => setRules(e.target.checked)} className="mt-0.5 accent-black" />
              <span>Ich stimme den Community-Regeln zu: kein Mobbing, keine Belästigung, keine rechtswidrigen oder anstößigen Inhalte. Verstöße können zur Sperrung führen.</span>
            </label>
          )}
          {shown && <p role="alert" className={`rounded-xl px-3 py-2 text-sm font-semibold ${shown.t === 'err' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-800'}`}>{shown.s}</p>}
          <button disabled={busy} className="w-full rounded-full bg-neutral-900 py-3.5 font-extrabold text-snap transition active:scale-95 disabled:opacity-50">{busy ? 'Bitte warten …' : mode === 'in' ? 'Einloggen' : 'Konto erstellen'}</button>
        </form>
        <div className="mb-auto" />
      </div>
    </div>
  );
}
