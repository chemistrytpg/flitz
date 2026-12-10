import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { SnapContent } from '../types';
import SnapFace from './SnapFace';

export default function SnapPeek({ snap, seconds, onClose }: { snap: SnapContent; seconds: number | null; onClose: () => void }) {
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    if (seconds == null) return;
    const t = setInterval(() => setLeft(l => l - 0.1), 100);
    return () => clearInterval(t);
  }, [seconds]);
  useEffect(() => { if (seconds != null && left <= 0) onClose(); }, [left]);
  return (
    <div className="absolute inset-0 z-50 animate-fade bg-black" onClick={onClose}>
      <SnapFace snap={snap} className="h-full w-full" emojiClass="text-9xl" />
      {seconds != null && <div className="absolute inset-x-0 top-0 h-1 bg-white/30"><div className="h-full bg-white" style={{ width: `${(left / seconds) * 100}%` }} /></div>}
      <div className="absolute right-4 top-5 flex items-center gap-2 text-white">
        {seconds != null && <span className="rounded-full bg-black/50 px-3 py-1 text-sm font-bold">{Math.max(0, Math.ceil(left))}s</span>}
        <button aria-label="Schließen" className="rounded-full bg-black/50 p-2"><X className="h-5 w-5" /></button>
      </div>
    </div>
  );
}
