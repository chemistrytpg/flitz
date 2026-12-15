import { useState } from 'react';
import { Check, EyeOff, Send, Sparkles, X, Globe } from 'lucide-react';
import { useStore } from '../store';
import Avatar from './Avatar';
import Toggle from './Toggle';

export default function SendModal({ image, onClose, onDone }: { image: string; onClose: () => void; onDone: () => void }) {
  const { friends, sendSnap, postDiscover } = useStore();
  const [sel, setSel] = useState<string[]>([]);
  const [eph, setEph] = useState(true);
  const [story, setStory] = useState(false);
  const [pub, setPub] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const toggle = (id: string) => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const ok = sel.length > 0 || story || pub;
  return (
    <div className="absolute inset-0 z-40 flex animate-fade items-end bg-black/50" onClick={onClose}>
      <div className="flex max-h-[85%] w-full animate-slide-up flex-col rounded-t-3xl bg-white text-neutral-900" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-lg font-extrabold">Senden an</h2>
          <button onClick={onClose} aria-label="Schließen" className="rounded-full p-1 hover:bg-neutral-100"><X /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-2">
          {friends.map(f => (
            <button key={f.id} onClick={() => toggle(f.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 hover:bg-neutral-50">
              <Avatar f={f} size={40} />
              <span className="flex-1 text-left font-semibold">{f.name}</span>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${sel.includes(f.id) ? 'border-accent-blue bg-accent-blue text-white' : 'border-neutral-300'}`}>
                {sel.includes(f.id) && <Check className="h-4 w-4" />}
              </span>
            </button>
          ))}
        </div>
        <div className="space-y-3 border-t px-5 py-4">
          <label className="flex items-center gap-3"><EyeOff className="h-5 w-5 text-accent-red" /><span className="flex-1 text-sm font-semibold">Nach dem Öffnen ausblenden</span><Toggle on={eph} onChange={setEph} label="Nach dem Öffnen ausblenden" /></label>
          <label className="flex items-center gap-3"><Sparkles className="h-5 w-5 text-accent-purple" /><span className="flex-1 text-sm font-semibold">Zu meiner Story hinzufügen</span><Toggle on={story} onChange={setStory} label="Zu meiner Story" /></label>
          <label className="flex items-center gap-3"><Globe className="h-5 w-5 text-accent-blue" /><span className="flex-1 text-sm font-semibold">In „Entdecken“ posten<span className="block text-xs font-normal text-neutral-500">Für alle angemeldeten Nutzer sichtbar</span></span><Toggle on={pub} onChange={setPub} label="In Entdecken posten" /></label>
          {err && <p role="alert" className="text-sm text-accent-red">{err}</p>}
          <button disabled={!ok} onClick={async () => { if (pub) { const e = await postDiscover(image); if (e) { setErr(e); return; } } if (sel.length > 0 || story) sendSnap(sel, image, { ephemeral: eph, toStory: story }); onDone(); }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-snap py-3 font-extrabold text-neutral-900 transition active:scale-95 disabled:opacity-40">
            <Send className="h-5 w-5" /> Senden{sel.length > 0 && ` (${sel.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
