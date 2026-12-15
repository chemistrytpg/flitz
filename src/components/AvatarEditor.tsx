import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Dices, X } from 'lucide-react';
import type { AvatarConfig } from '../types';
import Flitzie, { BG, DEFAULT_CFG, HAIR_COLOR, randomCfg, SKIN, TOP_COLOR } from './Flitzie';

const TABS: { k: keyof AvatarConfig; label: string; n?: number; pal?: string[] }[] = [
  { k: 'skin', label: 'Haut', pal: SKIN },
  { k: 'hair', label: 'Frisur', n: 8 },
  { k: 'hairColor', label: 'Haarfarbe', pal: HAIR_COLOR },
  { k: 'eyes', label: 'Augen', n: 5 },
  { k: 'brows', label: 'Brauen', n: 4 },
  { k: 'mouth', label: 'Mund', n: 5 },
  { k: 'glasses', label: 'Brille', n: 4 },
  { k: 'top', label: 'Oberteil', n: 4 },
  { k: 'topColor', label: 'Farbe', pal: TOP_COLOR },
  { k: 'bg', label: 'Hintergrund', pal: BG },
];

export default function AvatarEditor({ initial, onClose, onSave }: { initial?: AvatarConfig | null; onClose: () => void; onSave: (c: AvatarConfig) => Promise<string | null> }) {
  const [cfg, setCfg] = useState<AvatarConfig>({ ...DEFAULT_CFG, ...(initial ?? {}) });
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const t = TABS[tab];
  const set = (k: keyof AvatarConfig, v: number) => setCfg(c => ({ ...c, [k]: v }));
  const save = async () => { setBusy(true); const e = await onSave(cfg); setBusy(false); if (e) setErr(e); else onClose(); };
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-center bg-black/55 md:items-center md:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label="Charakter bauen">
      <div className="theme-panel flex h-full w-full max-w-[460px] animate-slide-up flex-col overflow-hidden md:h-[min(780px,100%)] md:rounded-[30px]" onClick={e => e.stopPropagation()}>
        <header className="flex items-center gap-2 px-4 py-3">
          <h2 className="flex-1 text-lg font-extrabold">Charakter bauen</h2>
          <button onClick={() => setCfg(randomCfg())} aria-label="Zufällig" className="rounded-full p-2 text-violet-500 hover:bg-violet-500/10"><Dices /></button>
          <button onClick={onClose} aria-label="Schließen" className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10"><X /></button>
        </header>
        <div className="flex justify-center py-2"><div className="overflow-hidden rounded-full ring-4 ring-violet-500/30"><Flitzie cfg={cfg} size={150} /></div></div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-3">
          {TABS.map((x, i) => <button key={x.k} onClick={() => setTab(i)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${i === tab ? 'bg-violet-600 text-white' : 'bg-black/5 text-[var(--muted)] dark:bg-white/10'}`}>{x.label}</button>)}
        </div>
        <div className="no-scrollbar grid flex-1 grid-cols-4 content-start gap-3 overflow-y-auto px-4 pb-4">
          {t.pal
            ? t.pal.map((col, i) => <button key={col} onClick={() => set(t.k, i)} aria-label={`${t.label} ${i + 1}`} className={`mx-auto h-14 w-14 rounded-full ring-offset-2 transition ${cfg[t.k] === i ? 'ring-4 ring-violet-500' : 'ring-1 ring-black/10'}`} style={{ background: col }} />)
            : Array.from({ length: t.n ?? 0 }, (_, i) => (
              <button key={i} onClick={() => set(t.k, i)} aria-label={`${t.label} ${i + 1}`} className={`mx-auto overflow-hidden rounded-2xl transition ${cfg[t.k] === i ? 'ring-4 ring-violet-500' : 'ring-1 ring-black/10'}`}><Flitzie cfg={{ ...cfg, [t.k]: i }} size={64} /></button>
            ))}
        </div>
        {err && <p className="px-4 text-sm text-red-500">{err}</p>}
        <div className="border-t border-[var(--line)] p-4"><button disabled={busy} onClick={save} className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3.5 font-extrabold text-white disabled:opacity-50">{busy ? 'Speichern …' : 'Speichern'}</button></div>
      </div>
    </div>,
    document.body,
  );
}
