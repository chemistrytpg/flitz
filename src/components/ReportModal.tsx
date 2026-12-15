import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { useStore } from '../store';
import type { Friend, Message } from '../types';

const REASONS = ['Belästigung oder Mobbing', 'Unangemessene Inhalte', 'Spam oder Betrug', 'Gefälschtes Profil', 'Sonstiges'];

export default function ReportModal({ friend, message, discoverId, onClose }: { friend: Friend; message?: Message; discoverId?: string; onClose: () => void }) {
  const { reportUser } = useStore();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [state, setState] = useState<'form' | 'sending' | 'done' | string>('form');
  const submit = async () => { setState('sending'); const err = await reportUser(friend.id, reason, details.trim(), message, discoverId); setState(err ?? 'done'); };
  const failed = state !== 'form' && state !== 'sending' && state !== 'done';
  return (
    <div className="absolute inset-0 z-50 flex animate-fade items-end bg-black/50" onClick={onClose}>
      <div className="w-full animate-slide-up rounded-t-3xl bg-white p-5" onClick={e => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Flag className="h-5 w-5 text-accent-red" />{message ? 'Nachricht melden' : `@${friend.username} melden`}</h2>
          <button onClick={onClose} aria-label="Schließen" className="rounded-full p-1 hover:bg-neutral-100"><X /></button>
        </div>
        {state === 'done' ? (
          <div className="py-6 text-center">
            <div className="text-4xl">✅</div>
            <p className="mt-2 font-bold">Danke für deine Meldung.</p>
            <p className="text-sm text-neutral-500">Unser Team prüft sie. Du kannst die Person zusätzlich blockieren.</p>
            <button onClick={onClose} className="mt-4 rounded-full bg-snap px-6 py-2.5 font-extrabold">Fertig</button>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              {REASONS.map(r => (
                <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${reason === r ? 'bg-neutral-100' : ''}`}>
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-black" />
                  <span className="text-sm font-semibold">{r}</span>
                </label>
              ))}
            </div>
            <textarea value={details} onChange={e => setDetails(e.target.value)} maxLength={500} rows={3} placeholder="Weitere Details (optional)" className="mt-3 w-full resize-none rounded-xl bg-neutral-100 p-3 text-sm outline-none" />
            {failed && <p className="mt-2 text-sm text-accent-red">{state}</p>}
            <button disabled={state === 'sending'} onClick={submit} className="mt-3 w-full rounded-full bg-accent-red py-3 font-extrabold text-white disabled:opacity-50">{state === 'sending' ? 'Wird gesendet …' : 'Melden'}</button>
          </>
        )}
      </div>
    </div>
  );
}
