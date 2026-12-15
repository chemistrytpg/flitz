import { useEffect, useState } from 'react';
import { Bell, Camera, LogOut, Moon, RotateCcw, ShieldCheck, Sun, Volume2, X, Zap, Users, Trash2, Monitor, Smile } from 'lucide-react';
import Avatar from './Avatar';
import AvatarEditor from './AvatarEditor';
import { LegalModal, type Doc } from './Legal';
import { useAuth } from '../auth';
import { useStore } from '../store';
import Snapcode from './Snapcode';
import Toggle from './Toggle';

type Theme = 'light' | 'dark' | 'system';
export default function ProfileModal({ onClose, onAdmin, onFriends }: { onClose: () => void; onAdmin: () => void; onFriends: () => void }) {
  const { profile, settings, updateSettings, updateProfile, updateAvatar, updateAvatarConfig, removeAvatarPhoto, reset, cloud, me } = useStore();
  const { signOut, deleteAccount } = useAuth();
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('flitz-theme') as Theme) || 'system');
  const [deleting, setDeleting] = useState(false);
  const [legal, setLegal] = useState<Doc | null>(null);
  const [editor, setEditor] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState('');
  const saveAvatar = async (file?: File) => { if (!file) return; setAvatarBusy(true); const err = await updateAvatar(file); setAvatarBusy(false); setAvatarMessage(err || 'Profilbild aktualisiert.'); };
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
        <div className="relative"><Avatar f={{ emoji: profile.emoji, avatarUrl: profile.avatarUrl, avatarConfig: profile.avatarConfig, color: '#c4b5fd', name: profile.name }} size={104} className="ring-4 ring-white/80"/><label className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-violet-700 shadow-lg"><Camera size={17}/><input type="file" accept="image/*" className="hidden" disabled={avatarBusy} onChange={e => { void saveAvatar(e.target.files?.[0]); e.currentTarget.value = ''; }}/></label></div>
        <Snapcode username={profile.username} />
        {cloud ? <div className="text-2xl font-extrabold">{profile.name}</div> : <input value={profile.name} onChange={e => updateProfile({ name: e.target.value })} aria-label="Anzeigename" className="w-full bg-transparent text-center text-2xl font-extrabold outline-none" />}
        <div className="text-sm font-semibold text-white/75">@{profile.username}{me?.role === 'admin' && ' · Admin'}</div>
        <div className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">{avatarBusy ? 'Bild wird hochgeladen …' : 'Profilbild & Avatar bearbeiten'}</div>
        <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-4 py-1.5 font-extrabold"><Zap className="h-4 w-4 fill-current" />Score {profile.score.toLocaleString('de-DE')}</div>
      </div>
      <div className="space-y-5 px-6 py-5">
        <section className="rounded-3xl border border-[var(--line)] p-4">
          <h3 className="font-extrabold">Dein Profilbild</h3>
          <p className="mb-3 text-xs text-[var(--muted)]">Gestalte einen Charakter oder lade ein eigenes Foto hoch.</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setEditor(true)} className="flex flex-col items-center gap-1.5 rounded-2xl bg-violet-500/10 p-3 text-sm font-bold text-violet-500"><Smile size={20} />Charakter bauen</button>
            <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-violet-500/10 p-3 text-sm font-bold text-violet-500"><Camera size={20} />Foto hochladen<input type="file" accept="image/*" className="hidden" disabled={avatarBusy} onChange={e => { void saveAvatar(e.target.files?.[0]); e.currentTarget.value = ''; }} /></label>
          </div>
          {profile.avatarUrl && <button onClick={async () => setAvatarMessage((await removeAvatarPhoto()) || 'Foto entfernt.')} className="mt-2 w-full rounded-xl py-2 text-xs font-bold text-[var(--muted)]">Foto entfernen</button>}
          {avatarMessage && <p role="status" className="mt-2 text-xs font-semibold text-violet-500">{avatarMessage}</p>}
        </section>
        <button onClick={() => { onClose(); onFriends(); }} className="flex w-full items-center gap-3 rounded-2xl bg-violet-500/10 p-4 text-left"><Users className="h-5 w-5 text-violet-500"/><span className="flex-1 font-bold">Freunde verwalten</span><span className="text-xs text-[var(--muted)]">Suchen & hinzufügen →</span></button>
        <div><h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Darstellung</h3><div className="grid grid-cols-3 gap-2">{([{id:'light',label:'Hell',Icon:Sun},{id:'dark',label:'Dunkel',Icon:Moon},{id:'system',label:'System',Icon:Monitor}] as const).map(x => <button key={x.id} onClick={() => setTheme(x.id)} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-sm font-bold transition ${theme === x.id ? 'border-violet-500 bg-violet-500/10 text-violet-500' : 'border-[var(--line)]'}`}><x.Icon size={19}/>{x.label}</button>)}</div></div>
        <div><h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Einstellungen</h3><div className="space-y-4"><label className="flex items-center gap-3"><Volume2 className="h-5 w-5"/><span className="flex-1 font-semibold">Ton</span><Toggle on={settings.sound} onChange={v => updateSettings({ sound: v })} label="Ton"/></label><label className="flex items-center gap-3"><Bell className="h-5 w-5"/><span className="flex-1 font-semibold">Benachrichtigungen</span><Toggle on={settings.notifications} onChange={v => updateSettings({ notifications: v })} label="Benachrichtigungen"/></label></div></div>
        {me?.role === 'admin' && <button onClick={() => { onClose(); onAdmin(); }} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-neutral-900 py-3 font-bold text-white"><ShieldCheck className="h-4 w-4"/>Moderation öffnen</button>}
        {cloud ? <><button onClick={() => { onClose(); void signOut(); }} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] py-3 font-bold"><LogOut className="h-4 w-4"/>Abmelden</button><button disabled={deleting} onClick={() => void removeAccount()} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/30 py-3 font-bold text-red-500 disabled:opacity-50"><Trash2 className="h-4 w-4"/>{deleting ? 'Konto wird gelöscht …' : 'Konto dauerhaft löschen'}</button></>
          : <button onClick={() => { if (confirm('Alle Demo-Daten zurücksetzen?')) { reset(); onClose(); } }} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] py-3 font-bold text-red-500"><RotateCcw className="h-4 w-4"/>Demo-Daten zurücksetzen</button>}
        <nav className="flex justify-center gap-4 pb-1 text-xs font-semibold text-[var(--muted)]">{(['datenschutz', 'bedingungen', 'impressum'] as Doc[]).map(d => <button key={d} onClick={() => setLegal(d)} className="underline">{d === 'datenschutz' ? 'Datenschutz' : d === 'bedingungen' ? 'Bedingungen' : 'Impressum'}</button>)}</nav>
        {legal && <LegalModal initial={legal} onClose={() => setLegal(null)} />}
        {editor && <AvatarEditor initial={profile.avatarConfig} onClose={() => setEditor(false)} onSave={async c => { const e = await updateAvatarConfig(c); if (!e) setAvatarMessage('Charakter gespeichert.'); return e; }} />}
      </div>
    </div>
  </div>;
}
