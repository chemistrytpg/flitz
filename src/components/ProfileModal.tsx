import { Bell, LogOut, RotateCcw, ShieldCheck, Volume2, X, Zap } from 'lucide-react';
import { useAuth } from '../auth';
import { useStore } from '../store';
import Snapcode from './Snapcode';
import Toggle from './Toggle';

export default function ProfileModal({ onClose, onAdmin }: { onClose: () => void; onAdmin: () => void }) {
  const { profile, settings, updateSettings, updateProfile, reset, cloud, me } = useStore();
  const { signOut } = useAuth();
  return (
    <div className="absolute inset-0 z-40 flex animate-fade items-end bg-black/50" onClick={onClose}>
      <div className="no-scrollbar max-h-[92%] w-full animate-slide-up overflow-y-auto rounded-t-3xl bg-white" onClick={e => e.stopPropagation()}>
        <div className="flex flex-col items-center gap-3 bg-snap px-6 pb-8 pt-5">
          <button onClick={onClose} aria-label="Schließen" className="self-end rounded-full bg-black/10 p-1.5"><X className="h-5 w-5" /></button>
          <Snapcode username={profile.username} />
          {cloud ? <div className="text-2xl font-extrabold">{profile.name}</div>
            : <input value={profile.name} onChange={e => updateProfile({ name: e.target.value })} aria-label="Anzeigename" className="w-full bg-transparent text-center text-2xl font-extrabold outline-none" />}
          <div className="text-sm font-semibold text-neutral-700">@{profile.username}{me?.role === 'admin' && ' · Admin'}</div>
          <div className="flex items-center gap-1.5 rounded-full bg-black px-4 py-1.5 font-extrabold text-snap"><Zap className="h-4 w-4 fill-current" />Score {profile.score.toLocaleString('de-DE')}</div>
        </div>
        <div className="space-y-4 px-6 py-5">
          <h3 className="text-sm font-extrabold text-neutral-500">Einstellungen</h3>
          <label className="flex items-center gap-3"><Volume2 className="h-5 w-5" /><span className="flex-1 font-semibold">Ton</span><Toggle on={settings.sound} onChange={v => updateSettings({ sound: v })} label="Ton" /></label>
          <label className="flex items-center gap-3"><Bell className="h-5 w-5" /><span className="flex-1 font-semibold">Benachrichtigungen</span><Toggle on={settings.notifications} onChange={v => updateSettings({ notifications: v })} label="Benachrichtigungen" /></label>
          {me?.role === 'admin' && <button onClick={() => { onClose(); onAdmin(); }} className="flex w-full items-center justify-center gap-2 rounded-full bg-neutral-900 py-2.5 font-bold text-snap"><ShieldCheck className="h-4 w-4" />Moderation öffnen</button>}
          {cloud
            ? <button onClick={() => { onClose(); signOut(); }} className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-neutral-200 py-2.5 font-bold"><LogOut className="h-4 w-4" />Abmelden</button>
            : <button onClick={() => { if (confirm('Alle Demo-Daten zurücksetzen?')) { reset(); onClose(); } }} className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-neutral-200 py-2.5 font-bold text-accent-red"><RotateCcw className="h-4 w-4" />Demo-Daten zurücksetzen</button>}
        </div>
      </div>
    </div>
  );
}
