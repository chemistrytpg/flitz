import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { cloud } from '../services/cloud';
import type { MediaInfo } from '../types';

const cache = new Map<string, { url: string; exp: number }>();
export function useSignedUrl(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(() => (path ? cache.get(path)?.url ?? null : null));
  useEffect(() => {
    if (!path) { setUrl(null); return; }
    const hit = cache.get(path);
    if (hit && hit.exp > Date.now()) { setUrl(hit.url); return; }
    let alive = true;
    void cloud.signedUrl(path).then(u => { if (!alive) return; if (u) cache.set(path, { url: u, exp: Date.now() + 50 * 60 * 1000 }); setUrl(u); });
    return () => { alive = false; };
  }, [path]);
  return url;
}
const sizeLabel = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function MediaBubble({ media }: { media: MediaInfo }) {
  const url = useSignedUrl(media.path);
  if (!url) return <div className="h-32 w-44 animate-pulse rounded-2xl bg-neutral-200" aria-label="Medien werden geladen" />;
  if (media.type === 'image') return <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={media.name} loading="lazy" className="max-h-64 max-w-full rounded-2xl object-cover" /></a>;
  if (media.type === 'video') return <video src={url} controls playsInline preload="metadata" className="max-h-64 max-w-full rounded-2xl bg-black" />;
  if (media.type === 'audio') return <audio src={url} controls preload="metadata" className="max-w-full" />;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" download={media.name} className="flex max-w-[78%] items-center gap-3 rounded-2xl bg-neutral-100 px-3.5 py-3 text-left">
      <FileText className="h-6 w-6 shrink-0 text-violet-500" />
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{media.name}</span><span className="text-xs text-neutral-500">{sizeLabel(media.size)}</span></span>
      <Download className="h-4 w-4 shrink-0 text-neutral-500" />
    </a>
  );
}
