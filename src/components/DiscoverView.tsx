import { useEffect, useState } from 'react';
import { Compass, Flag, Heart, RefreshCw, Trash2 } from 'lucide-react';
import { ago } from '../lib/time';
import { cloud } from '../services/cloud';
import { useStore } from '../store';
import type { DiscoverPost, Message } from '../types';
import Avatar from './Avatar';
import ReportModal from './ReportModal';

export default function DiscoverView({ active, onCamera }: { active: boolean; onCamera: () => void }) {
  const { me } = useStore();
  const [posts, setPosts] = useState<DiscoverPost[] | null>(null);
  const [sort, setSort] = useState<'new' | 'top'>('new');
  const [report, setReport] = useState<DiscoverPost | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = () => { setErr(null); return cloud.discoverList(me.id).then(setPosts).catch(() => { setErr('Beiträge konnten nicht geladen werden. Wurde die Datenbank-Migration ausgeführt?'); setPosts([]); }); };
  useEffect(() => { if (active && posts === null) void load(); }, [active]);
  const list = posts ? [...posts].sort(sort === 'new' ? (a, b) => b.ts - a.ts : (a, b) => b.likes - a.likes || b.ts - a.ts) : [];
  const like = (p: DiscoverPost) => {
    const liked = !p.liked;
    setPosts(ps => ps?.map(x => (x.id === p.id ? { ...x, liked, likes: x.likes + (liked ? 1 : -1) } : x)) ?? null);
    void cloud.discoverLike(me.id, p.id, liked);
  };
  const del = async (p: DiscoverPost) => {
    if (!confirm('Beitrag löschen?')) return;
    const e = await cloud.discoverDelete(p.id, p.image);
    if (e) setErr(e); else setPosts(ps => ps?.filter(x => x.id !== p.id) ?? null);
  };
  const pseudo = (p: DiscoverPost): Message => ({ id: `discover-${p.id}`, friendId: p.authorId, from: 'them', ts: p.ts, text: p.caption, snap: { image: p.image, bg: '#111' } });
  const act = 'flex flex-col items-center gap-1 text-xs font-bold text-white drop-shadow';
  return (
    <div className="relative h-full bg-black text-white">
      <div className="absolute inset-x-0 top-14 z-10 flex items-center justify-center gap-2">
        {(['new', 'top'] as const).map(s => <button key={s} onClick={() => setSort(s)} className={`rounded-full px-4 py-1.5 text-xs font-extrabold backdrop-blur transition ${sort === s ? 'bg-white text-neutral-900' : 'bg-black/40 text-white'}`}>{s === 'new' ? 'Neu' : 'Beliebt'}</button>)}
        <button onClick={() => void load()} aria-label="Aktualisieren" className="rounded-full bg-black/40 p-2 backdrop-blur"><RefreshCw className="h-3.5 w-3.5" /></button>
      </div>
      {posts === null && <p className="flex h-full items-center justify-center text-sm text-white/60">Lade Beiträge …</p>}
      {posts !== null && list.length === 0 && (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-10 text-center">
          <Compass className="h-12 w-12 text-violet-400" />
          <p className="text-lg font-extrabold">Noch nichts los</p>
          <p className="text-sm text-white/60">{err ?? 'Sei die erste Person und poste ein Foto für alle.'}</p>
          <button onClick={onCamera} className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-extrabold">Foto aufnehmen</button>
        </div>
      )}
      {list.length > 0 && (
        <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-scroll">
          {list.map(p => (
            <article key={p.id} className="relative h-full w-full snap-start" onDoubleClick={() => !p.liked && like(p)}>
              <img src={p.image} alt={p.caption || `Beitrag von ${p.author.name}`} loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 pb-20 pt-24">
                <div className="flex items-center gap-2.5"><Avatar f={p.author} size={40} /><div className="min-w-0"><p className="truncate text-sm font-extrabold">{p.author.name}</p><p className="text-xs text-white/70">@{p.author.username} · {ago(p.ts)}</p></div></div>
                {p.caption && <p className="mt-2 pr-16 text-sm">{p.caption}</p>}
              </div>
              <div className="absolute bottom-24 right-3 flex flex-col items-center gap-5">
                <button onClick={() => like(p)} aria-pressed={p.liked} aria-label="Gefällt mir" className={act}><Heart className={`h-8 w-8 transition ${p.liked ? 'scale-110 fill-red-500 text-red-500' : ''}`} />{p.likes}</button>
                {p.authorId === me.id
                  ? <button onClick={() => void del(p)} aria-label="Beitrag löschen" className={act}><Trash2 className="h-7 w-7" />Löschen</button>
                  : <button onClick={() => setReport(p)} aria-label="Beitrag melden" className={act}><Flag className="h-7 w-7" />Melden</button>}
              </div>
            </article>
          ))}
        </div>
      )}
      {err && list.length > 0 && <p className="absolute inset-x-4 top-28 z-10 rounded-xl bg-red-500/90 px-3 py-2 text-xs font-semibold">{err}</p>}
      {report && <ReportModal friend={report.author} message={pseudo(report)} discoverId={report.id} onClose={() => setReport(null)} />}
    </div>
  );
}
