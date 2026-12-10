import { Plus } from 'lucide-react';
import { ago } from '../lib/time';
import { useStore } from '../store';
import Avatar from './Avatar';
import SnapFace from './SnapFace';

export default function StoriesView({ onOpen, onCamera }: { onOpen: (id: string) => void; onCamera: () => void }) {
  const { stories, friends } = useStore();
  const who = (id: string) => (id === 'me' ? { name: 'Meine Story', emoji: '😎', color: '#FFFC00' } : friends.find(f => f.id === id));
  const list = stories.filter(s => who(s.authorId)).sort((a, b) => Number(a.seen) - Number(b.seen));
  const mine = stories.find(s => s.authorId === 'me');
  const ring = (seen: boolean) => (seen ? 'bg-neutral-300' : 'bg-gradient-to-tr from-accent-purple via-accent-red to-snap');
  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-white">
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 pb-3 pt-1">
        <button onClick={() => (mine ? onOpen('me') : onCamera())} className="flex w-16 shrink-0 flex-col items-center gap-1">
          <span className="relative">
            <span className={`block rounded-full p-[3px] ${mine ? ring(mine.seen) : 'bg-neutral-200'}`}><span className="block rounded-full bg-white p-0.5"><Avatar f={{ emoji: '😎', color: '#FFFC00' }} size={52} /></span></span>
            <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-accent-blue text-white"><Plus className="h-3 w-3" /></span>
          </span>
          <span className="w-full truncate text-center text-xs font-semibold">Meine Story</span>
        </button>
        {list.filter(s => s.authorId !== 'me').map(s => {
          const f = who(s.authorId)!;
          return (
            <button key={s.authorId} onClick={() => onOpen(s.authorId)} className="flex w-16 shrink-0 flex-col items-center gap-1">
              <span className={`block rounded-full p-[3px] ${ring(s.seen)}`}><span className="block rounded-full bg-white p-0.5"><Avatar f={f} size={52} /></span></span>
              <span className="w-full truncate text-center text-xs font-semibold">{f.name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
      <h2 className="px-4 pb-2 text-sm font-extrabold text-neutral-500">Für dich</h2>
      <div className="grid grid-cols-2 gap-3 px-4 pb-6">
        {list.map(s => {
          const f = who(s.authorId)!; const first = s.items[s.items.length - 1];
          return (
            <button key={s.authorId} onClick={() => onOpen(s.authorId)} className="relative aspect-[3/4] overflow-hidden rounded-2xl text-left transition active:scale-95">
              <SnapFace snap={first} className="absolute inset-0" emojiClass="text-6xl" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10 text-white">
                <div className="truncate text-sm font-extrabold">{f.name}</div>
                <div className="text-xs text-white/80">{ago(first.ts)}</div>
              </div>
              {!s.seen && <span className="absolute right-2.5 top-2.5 h-3 w-3 rounded-full border-2 border-white bg-accent-blue" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
