import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, LogOut, UserMinus, UserPlus, Users, X } from 'lucide-react';
import { useStore } from '../store';
import type { ChatGroup, Friend } from '../types';
import Avatar from './Avatar';

export function GroupAvatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <div aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 font-extrabold text-white shadow-sm" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {name.trim().slice(0, 2).toUpperCase() || <Users size={size * 0.45} />}
    </div>
  );
}

function Pick({ list, sel, toggle }: { list: Friend[]; sel: string[]; toggle: (id: string) => void }) {
  return (
    <div className="space-y-1">
      {list.length === 0 && <p className="py-2 text-sm text-[var(--muted)]">Keine Freunde zum Hinzufügen.</p>}
      {list.map(f => (
        <button key={f.id} onClick={() => toggle(f.id)} aria-pressed={sel.includes(f.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10">
          <Avatar f={f} size={38} />
          <span className="flex-1 truncate text-sm font-bold">{f.name}</span>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${sel.includes(f.id) ? 'border-violet-600 bg-violet-600 text-white' : 'border-neutral-300'}`}>{sel.includes(f.id) && <Check size={14} />}</span>
        </button>
      ))}
    </div>
  );
}

export default function GroupModal({ group, onClose, onLeft }: { group?: ChatGroup; onClose: () => void; onLeft?: () => void }) {
  const { friends, me, createGroup, addGroupMembers, removeGroupMember, leaveGroup } = useStore();
  const [name, setName] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const owner = group?.ownerId === me.id;
  const memberIds = new Set(group?.members.map(m => m.id));
  const toggle = (id: string) => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const run = async (fn: () => Promise<string | null>, done?: () => void) => {
    setBusy(true); setErr(null); const e = await fn(); setBusy(false);
    if (e) setErr(e); else done?.();
  };
  const primary = 'w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 font-extrabold text-white disabled:opacity-40';
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-center bg-black/55 md:items-center md:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label={group ? 'Gruppe' : 'Neue Gruppe'}>
      <div className="theme-panel flex h-full w-full max-w-[460px] animate-slide-up flex-col overflow-hidden md:h-[min(780px,100%)] md:rounded-[30px]" onClick={e => e.stopPropagation()}>
        <header className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
          {group && <GroupAvatar name={group.name} size={40} />}
          <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-extrabold">{group ? group.name : 'Neue Gruppe'}</h2>{group && <p className="text-xs text-[var(--muted)]">{group.members.length} Mitglieder</p>}</div>
          <button onClick={onClose} aria-label="Schließen" className="rounded-full p-1.5 hover:bg-black/5 dark:hover:bg-white/10"><X /></button>
        </header>
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {!group && (
            <>
              <input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="Gruppenname" aria-label="Gruppenname" className="theme-input w-full rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-violet-500" />
              <div><p className="mb-1 text-xs font-extrabold uppercase tracking-wide text-[var(--muted)]">Mitglieder auswählen ({sel.length}/19)</p><Pick list={friends} sel={sel} toggle={id => (sel.length < 19 || sel.includes(id)) && toggle(id)} /></div>
            </>
          )}
          {group && (
            <>
              <div>
                {group.members.map(m => (
                  <div key={m.id} className="flex items-center gap-3 py-2">
                    <Avatar f={m} size={40} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{m.name}{m.id === me.id && ' (Du)'}</p><p className="text-xs text-[var(--muted)]">@{m.username}{m.id === group.ownerId && ' · Leitung'}</p></div>
                    {owner && m.id !== me.id && <button aria-label={`${m.name} entfernen`} disabled={busy} onClick={() => void run(() => removeGroupMember(group.id, m.id))} className="rounded-xl p-2 text-red-500 hover:bg-red-500/10"><UserMinus size={18} /></button>}
                  </div>
                ))}
              </div>
              {owner && (
                <div>
                  <button onClick={() => setAdding(a => !a)} className="flex items-center gap-2 text-sm font-bold text-violet-500"><UserPlus size={16} />Mitglieder hinzufügen</button>
                  {adding && (
                    <div className="mt-2 space-y-2">
                      <Pick list={friends.filter(f => !memberIds.has(f.id))} sel={sel} toggle={toggle} />
                      <button disabled={busy || sel.length === 0} onClick={() => void run(() => addGroupMembers(group.id, sel), () => { setSel([]); setAdding(false); })} className={primary}>Hinzufügen ({sel.length})</button>
                    </div>
                  )}
                </div>
              )}
              <button disabled={busy} onClick={() => { if (confirm('Gruppe wirklich verlassen?')) void run(() => leaveGroup(group.id), () => { onClose(); onLeft?.(); }); }} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] py-3 text-sm font-bold text-red-500"><LogOut size={16} />Gruppe verlassen</button>
            </>
          )}
          {err && <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-500">{err}</p>}
        </div>
        {!group && <div className="border-t border-[var(--line)] p-4"><button disabled={busy || !name.trim() || sel.length === 0} onClick={() => void run(() => createGroup(name.trim(), sel), onClose)} className={primary}>{busy ? 'Erstelle …' : 'Gruppe erstellen'}</button></div>}
      </div>
    </div>,
    document.body,
  );
}
