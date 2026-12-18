import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../auth';
import { cloud } from '../services/cloud';
import { sb } from '../services/supabase';
import { useStore } from '../store';

interface W { id: string; reason: string; created_at: string }

// Zeigt Verwarnungen an und beendet die Sitzung sofort, wenn das Konto gesperrt wird.
export default function ModerationWatcher() {
  const { me } = useStore();
  const { signOut, notify } = useAuth();
  const [warnings, setWarnings] = useState<W[]>([]);
  useEffect(() => {
    void cloud.pendingWarnings().then(setWarnings).catch(() => {});
    const ch = sb.channel(`mod-${me.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_warnings', filter: `user_id=eq.${me.id}` }, p => setWarnings(w => [...w, p.new as W]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${me.id}` }, p => {
        if ((p.new as { banned?: boolean }).banned) { notify('Dein Konto wurde gesperrt.'); void signOut(); }
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [me.id]);
  if (warnings.length === 0) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-6" role="alertdialog" aria-modal="true" aria-label="Verwarnung">
      <div className="theme-panel w-full max-w-sm rounded-3xl p-6 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-2 text-xl font-extrabold">Verwarnung</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Ein Moderator hat dich verwarnt. Bei weiteren Verstößen kann dein Konto gesperrt werden.</p>
        <ul className="mt-3 space-y-2 text-left">{warnings.map(w => <li key={w.id} className="rounded-xl bg-amber-500/10 p-3 text-sm">{w.reason}</li>)}</ul>
        <button onClick={() => { void cloud.ackWarnings(); setWarnings([]); }} className="mt-4 w-full rounded-2xl bg-violet-600 py-3 font-extrabold text-white">Verstanden</button>
      </div>
    </div>,
    document.body,
  );
}
