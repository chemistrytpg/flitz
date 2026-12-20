import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Send, Trash2, X } from 'lucide-react';
import { downloadImage } from '../lib/image';
import { cloud, type MemoryItem } from '../services/cloud';
import SendModal from './SendModal';

const toDataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(blob); });
};

export default function MemoriesModal({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<MemoryItem[] | null>(null);
  const [sel, setSel] = useState<MemoryItem | null>(null);
  const [send, setSend] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { cloud.listMemories().then(setItems).catch(() => { setErr('Erinnerungen konnten nicht geladen werden. Wurde die Datenbank-Migration ausgeführt?'); setItems([]); }); }, []);
  const act = async (fn: () => Promise<void>) => { setErr(null); try { await fn(); } catch { setErr('Das hat nicht geklappt. Versuche es erneut.'); } };
  const remove = (it: MemoryItem) => act(async () => {
    if (!confirm('Erinnerung endgültig löschen?')) return;
    const e = await cloud.deleteMemory(it.id, it.path);
    if (e) setErr(e); else { setItems(x => x?.filter(y => y.id !== it.id) ?? null); setSel(null); }
  });
  const save = (it: MemoryItem) => act(async () => { const u = URL.createObjectURL(await (await fetch(it.url)).blob()); downloadImage(u); setTimeout(() => URL.revokeObjectURL(u), 5000); });
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-center bg-black/55 md:items-center md:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label="Erinnerungen">
      <div className="theme-panel relative flex h-full w-full max-w-[460px] animate-slide-up flex-col overflow-hidden md:h-[min(780px,100%)] md:rounded-[30px]" onClick={e => e.stopPropagation()}>
        <header className="flex items-center gap-2 border-b border-[var(--line)] px-4 py-3">
          <h2 className="flex-1 text-lg font-extrabold">Erinnerungen</h2>
          <button onClick={onClose} aria-label="Schließen" className="rounded-full p-1.5 hover:bg-black/5 dark:hover:bg-white/10"><X /></button>
        </header>
        <div className="no-scrollbar flex-1 overflow-y-auto p-3">
          {err && <p role="alert" className="mb-2 rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-500">{err}</p>}
          {items === null && <p className="py-10 text-center text-sm text-[var(--muted)]">Lade …</p>}
          {items?.length === 0 && !err && <p className="py-10 text-center text-sm text-[var(--muted)]">Noch keine Erinnerungen. Speichere Snaps mit dem Lesezeichen-Symbol.</p>}
          <div className="grid grid-cols-3 gap-1.5">
            {items?.map(it => <button key={it.id} onClick={() => setSel(it)} aria-label="Erinnerung öffnen"><img src={it.url} alt="" loading="lazy" className="aspect-[9/16] w-full rounded-xl object-cover" /></button>)}
          </div>
        </div>
        {sel && (
          <div className="absolute inset-0 z-10 flex flex-col bg-black">
            <img src={sel.url} alt="Erinnerung" className="min-h-0 flex-1 object-contain" />
            <div className="flex items-center justify-center gap-4 p-4 text-white">
              <button onClick={() => void act(async () => setSend(await toDataUrl(sel.url)))} aria-label="Senden" className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600"><Send size={20} /></button>
              <button onClick={() => void save(sel)} aria-label="Auf Gerät speichern" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15"><Download size={20} /></button>
              <button onClick={() => void remove(sel)} aria-label="Löschen" className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600"><Trash2 size={20} /></button>
              <button onClick={() => setSel(null)} aria-label="Zurück zur Übersicht" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15"><X size={20} /></button>
            </div>
          </div>
        )}
        {send && <SendModal image={send} onClose={() => setSend(null)} onDone={() => { setSend(null); setSel(null); onClose(); }} />}
      </div>
    </div>,
    document.body,
  );
}
