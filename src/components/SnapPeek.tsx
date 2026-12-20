import { useEffect, useState } from 'react';
import { Bookmark, Download, X } from 'lucide-react';
import { downloadImage } from '../lib/image';
import { useStore } from '../store';
import type { SnapContent } from '../types';
import SnapFace from './SnapFace';

export default function SnapPeek({ snap, seconds, onClose, allowSave = false }: { snap: SnapContent; seconds: number | null; onClose: () => void; allowSave?: boolean }) {
  const { saveMemory } = useStore();
  const [left, setLeft] = useState(seconds ?? 0);
  const [info, setInfo] = useState<string | null>(null);
  useEffect(() => {
    if (seconds == null) return;
    const t = setInterval(() => setLeft(l => l - 0.1), 100);
    return () => clearInterval(t);
  }, [seconds]);
  useEffect(() => { if (seconds != null && left <= 0) onClose(); }, [left]);
  const stop = (e: { stopPropagation(): void }) => e.stopPropagation();
  const toMemory = async () => { if (!snap.image) return; const e = await saveMemory(snap.image); setInfo(e ?? 'In Erinnerungen gespeichert ✓'); setTimeout(() => setInfo(null), 2500); };
  return (
    <div className="absolute inset-0 z-50 animate-fade bg-black" onClick={onClose}>
      <SnapFace snap={snap} className="h-full w-full" emojiClass="text-9xl" />
      {seconds != null && <div className="absolute inset-x-0 top-0 h-1 bg-white/30"><div className="h-full bg-white" style={{ width: `${(left / seconds) * 100}%` }} /></div>}
      <div className="absolute right-4 top-5 flex items-center gap-2 text-white">
        {seconds != null && <span className="rounded-full bg-black/50 px-3 py-1 text-sm font-bold">{Math.max(0, Math.ceil(left))}s</span>}
        <button aria-label="Schließen" className="rounded-full bg-black/50 p-2"><X className="h-5 w-5" /></button>
      </div>
      {allowSave && snap.image && (
        <div className="absolute inset-x-0 bottom-8 flex justify-center gap-4 text-white" onClick={stop}>
          <button onClick={() => downloadImage(snap.image!)} aria-label="Auf Gerät speichern" className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2.5 text-sm font-bold backdrop-blur"><Download className="h-4 w-4" />Speichern</button>
          <button onClick={() => void toMemory()} aria-label="In Erinnerungen speichern" className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2.5 text-sm font-bold backdrop-blur"><Bookmark className="h-4 w-4" />Erinnerung</button>
        </div>
      )}
      {info && <div role="status" className="absolute inset-x-0 bottom-24 mx-auto w-fit rounded-full bg-white px-4 py-2 text-sm font-bold text-neutral-900">{info}</div>}
    </div>
  );
}
