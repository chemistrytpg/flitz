import { useState } from 'react';
import type { AvatarConfig } from '../types';
import Flitzie from './Flitzie';

export default function Avatar({ f, size = 48, className = '' }: { f: { emoji?: string; color?: string; avatarUrl?: string | null; avatarConfig?: AvatarConfig | null; name?: string }; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const image = f.avatarUrl && !failed;
  return (
    <div className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white shadow-sm ${className}`} style={{ width: size, height: size, background: f.color || 'linear-gradient(135deg,#a78bfa,#f0abfc)' }}>
      {image ? <img src={f.avatarUrl!} alt={`Avatar ${f.name || ''}`} onError={() => setFailed(true)} className="h-full w-full object-cover" />
        : f.avatarConfig ? <Flitzie cfg={f.avatarConfig} size={size} />
        : <span aria-hidden="true" style={{ fontSize: size * 0.52, lineHeight: 1 }}>{f.emoji || '😎'}</span>}
      <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-black/5" />
    </div>
  );
}
