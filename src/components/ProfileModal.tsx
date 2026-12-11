import { useEffect, useState } from 'react';
import { Bell, LogOut, Moon, RotateCcw, ShieldCheck, Sun, Volume2, X, Zap, Users, Trash2, Monitor } from 'lucide-react';
import { useAuth } from '../auth';
import { useStore } from '../store';
import Snapcode from './Snapcode';
import Toggle from './Toggle';

type Theme = 'light' | 'dark' | 'system';
export default function ProfileModal({ onClose, onAdmin, onFriends }: { onClose: () => void; onAdmin: () => void; onFriends: () => void }) {
  const { profile, settings, updateSettings, updateProfile, reset, cloud, me } = useStore();
  const { signOut, deleteAccount } = useAuth();
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('flitz-theme') as Theme) || 'system');
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const apply = () => { const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; };
    apply(); localStorage.setItem('flitz-theme', theme);
    const media = window.matchMedia('(prefers-color-scheme: dark)'); media.addEventListener('change', apply); return () => media.removeEventListener('change', apply);
  }, [theme]);
  const removeAccount = async () => {
    if (!confirm('Dein Konto und deine zugehörigen Daten werden dauerhaft gelöscht. Dieser Vorgang kann nicht rückgängig gemacht werden. Fortfahren?')) return;
    setDeleting(true); const err = await deleteAccount(); setDeleting(false); if (err) alert(`Konto konnte nicht gelöscht werden: ${err}`);
  };
  return <div className="absolute inset-0 z-40 flex animate-fade items-end bg-black/55 backdrop-blur-sm" onClick={onClose}>
    <div className="theme-panel no-scrollbar max-h-[92%] w-full animate-slide-up overflow-y-auto rounded-t-[30px]" onClick={e => e.stopPropagation()}>
      <div className="flex flex-col items-center gap-3 bg-gradient-to-br from-violet-600 to-fuchsia-600 px-6 pb-8 pt-5 text-white">
        <button onClick={onClose} aria-label="Schließen" className="self-end rounded-full bg-white/15 p-1.5"><X className="h-5 w-5" /></button>
        <Snapcode username={profile.username} />
        {cloud ? <div className="text-2xl font-extrabold">{profile.name}</div> : <input value={profile.name} onChange={e => updateProfile({ name: e.target.value })} aria-label="Anzeigename" className="w-full bg-transparent text-center text-2xl font-extrabold outline-none" />}
        <div className="text-sm font-semibold text-white/75">@{profile.username}{me?.role === 'admin' && ' · Admin'}</div>
        <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-4 py-1.5 font-extrabold"><Zap className="h-4 w-4 fill-current" />Score {profile.score.toLocaleString('de-DE')}</div>
      </div>
      <div className="space-y-5 px-6 py-5">
        <button onClick={() => { onClose(); onFriends(); }} className="flex w-full items-center gap-3 rounded-2xl bg-violet-500/10 p-4 text-left"><Users className="h-5 w-5 text-violet-500"/><span className="flex-1 font-bold">Freunde verwalten</span><span className="text-xs text-[var(--muted)]">Suchen & hinzufügen →</span></button>
        <div><h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Darstellung</h3><div className="grid grid-cols-3 gap-2">{([{id:'light',label:'Hell',Icon:Sun},{id:'dark',label:'Dunkel',Icon:Moon},{id:'system',label:'System',Icon:Monitor}] as const).map(x => <button key={x.id} onClick={() => setTheme(x.id)} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-sm font-bold transition ${theme === x.id ? 'border-violet-500 bg-violet-500/10 text-violet-500' : 'border-[var(--line)]'}`}><x.Icon size={19}/>{x.label}</button>)}</div></div>
        <div><h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Einstellungen</h3><div className="space-y-4"><label className="flex items-center gap-3"><Volume2 className="h-5 w-5"/><span className="flex-1 font-semibold">Ton</span><Toggle on={settings.sound} onChange={v => updateSettings({ sound: v })} label="Ton"/></label><label className="flex items-center gap-3"><Bell className="h-5 w-5"/><span className="flex-1 font-semibold">Benachrichtigungen</span><Toggle on={settings.notifications} onChange={v => updateSettings({ notifications: v })} label="Benachrichtigungen"/></label></div></div>
        {me?.role === 'admin' && <button onClick={() => { onClose(); onAdmin(); }} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-neutral-900 py-3 font-bold text-white"><ShieldCheck className="h-4 w-4"/>Moderation öffnen</button>}
        {cloud ? <><button onClick={() => { onClose(); void signOut(); }} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] py-3 font-bold"><LogOut className="h-4 w-4"/>Abmelden</button><button disabled={deleting} onClick={() => void removeAccount()} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/30 py-3 font-bold text-red-500 disabled:opacity-50"><Trash2 className="h-4 w-4"/>{deleting ? 'Konto wird gelöscht …' : 'Konto dauerhaft löschen'}</button></>
          : <button onClick={() => { if (confirm('Alle Demo-Daten zurücksetzen?')) { reset(); onClose(); } }} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] py-3 font-bold text-red-500"><RotateCcw className="h-4 w-4"/>Demo-Daten zurücksetzen</button>}
      </div>
    </div>
  </div>;
}
