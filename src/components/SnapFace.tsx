import type { SnapContent } from '../types';
export default function SnapFace({ snap, className = '', emojiClass = 'text-7xl' }: { snap: SnapContent; className?: string; emojiClass?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: snap.bg }}>
      {snap.image && <img src={snap.image} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />}
      {!snap.image && snap.emoji && <div className={`absolute inset-0 flex items-center justify-center ${emojiClass}`}>{snap.emoji}</div>}
      {!snap.image && snap.caption && (
        <div className="absolute inset-x-0 top-[62%] -translate-y-1/2 bg-black/55 px-3 py-2 text-center text-lg font-bold text-white">{snap.caption}</div>
      )}
    </div>
  );
}
