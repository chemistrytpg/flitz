import type { AvatarConfig } from '../types';

export const SKIN = ['#FFDFC4', '#F0C08A', '#D9A066', '#B97A4B', '#8D5524', '#5C3A1E'];
export const HAIR_COLOR = ['#2B1B12', '#6A4A2B', '#B5651D', '#E6C068', '#C0392B', '#9B59B6', '#3498DB', '#E5E7EB'];
export const TOP_COLOR = ['#7C3AED', '#EF4444', '#10B981', '#3B82F6', '#F59E0B', '#111827', '#F9FAFB', '#EC4899'];
export const BG = ['#FFE066', '#FF8FAB', '#8ED1FC', '#A7F3D0', '#C4B5FD', '#FDBA74', '#94A3B8', '#1F2937'];
export const DEFAULT_CFG: AvatarConfig = { skin: 1, hair: 1, hairColor: 1, eyes: 1, brows: 1, mouth: 0, glasses: 0, top: 0, topColor: 0, bg: 0 };
const pick = (n: number) => Math.floor(Math.random() * n);
export const randomCfg = (): AvatarConfig => ({ skin: pick(6), hair: pick(8), hairColor: pick(8), eyes: pick(5), brows: pick(4), mouth: pick(5), glasses: Math.random() < 0.7 ? 0 : 1 + pick(3), top: pick(4), topColor: pick(8), bg: pick(8) });
const ink = '#1f1b2e';

function Hair({ s, col, layer }: { s: number; col: string; layer: 'back' | 'front' }) {
  if (layer === 'back') {
    if (s === 2) return <path fill={col} d="M25 46 Q22 80 32 88 L68 88 Q78 80 75 46 Q75 18 50 18 Q25 18 25 46Z" />;
    if (s === 7) return <path fill={col} d="M25 44 Q23 72 30 74 L70 74 Q77 72 75 44 Q75 18 50 18 Q25 18 25 44Z" />;
    return null;
  }
  switch (s) {
    case 1: return <path fill={col} d="M28 46 Q26 20 50 20 Q74 20 72 46 Q66 32 50 32 Q34 32 28 46Z" />;
    case 2: case 7: return <path fill={col} d="M27 46 Q28 22 50 22 Q72 22 73 46 Q64 30 50 34 Q36 30 27 46Z" />;
    case 3: return <g fill={col}><path d="M28 46 Q26 20 50 20 Q74 20 72 46 Q66 32 50 32 Q34 32 28 46Z" /><circle cx="50" cy="14" r="8" /></g>;
    case 4: return <g fill={col}>{[[32, 30, 9], [42, 24, 9], [54, 23, 9], [65, 28, 9], [28, 40, 7], [72, 40, 7], [50, 30, 8]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>;
    case 5: return <path fill={col} d="M43 30 Q50 0 57 30 Q50 24 43 30Z" />;
    case 6: return <path fill={col} d="M27 46 Q26 20 52 21 Q75 22 73 46 Q66 30 44 31 Q34 34 27 46Z" />;
    default: return null;
  }
}
function Eyes({ s }: { s: number }) {
  const L = 41, R = 59, y = 47;
  const arc = (x: number) => <path d={`M${x - 4} ${y + 1} Q${x} ${y - 4} ${x + 4} ${y + 1}`} />;
  const eye = (x: number) => <g><ellipse cx={x} cy={y} rx="4.4" ry="4.8" fill="#fff" /><circle cx={x + 0.6} cy={y + 0.4} r="2.5" fill={ink} /><circle cx={x + 1.4} cy={y - 0.6} r="0.8" fill="#fff" /></g>;
  switch (s) {
    case 0: return <g fill={ink}><circle cx={L} cy={y} r="2.4" /><circle cx={R} cy={y} r="2.4" /></g>;
    case 1: return <g>{eye(L)}{eye(R)}</g>;
    case 2: return <g fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round">{arc(L)}{arc(R)}</g>;
    case 3: return <g stroke={ink} strokeWidth="2.4" strokeLinecap="round"><path d={`M${L - 4} ${y} H${L + 4}`} /><path d={`M${R - 4} ${y} H${R + 4}`} /></g>;
    default: return <g><circle cx={L} cy={y} r="2.4" fill={ink} /><g fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round">{arc(R)}</g></g>;
  }
}
function Brows({ s }: { s: number }) {
  const p = { fill: 'none', stroke: ink, strokeWidth: 2, strokeLinecap: 'round' as const };
  switch (s) {
    case 1: return <g {...p}><path d="M36 38 H46" /><path d="M54 38 H64" /></g>;
    case 2: return <g {...p}><path d="M36 36 L46 39" /><path d="M64 36 L54 39" /></g>;
    case 3: return <g {...p}><path d="M36 39 Q41 34 46 38" /><path d="M54 38 Q59 34 64 39" /></g>;
    default: return null;
  }
}
function Mouth({ s }: { s: number }) {
  switch (s) {
    case 0: return <path d="M42 57 Q50 65 58 57" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />;
    case 1: return <g><path d="M41 56 Q50 69 59 56Z" fill="#7a1f2b" /><path d="M43 56 H57 Q50 61 43 56Z" fill="#fff" /></g>;
    case 2: return <path d="M44 59 H56" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />;
    case 3: return <g><path d="M43 57 Q50 65 57 57" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" /><path d="M47 61 Q50 69 53 61Z" fill="#ff7a8a" /></g>;
    default: return <ellipse cx="50" cy="60" rx="3.5" ry="4.5" fill="#7a1f2b" />;
  }
}
function Glasses({ s }: { s: number }) {
  switch (s) {
    case 1: return <g fill="none" stroke={ink} strokeWidth="1.8"><circle cx="41" cy="47" r="7" /><circle cx="59" cy="47" r="7" /><path d="M48 47 H52" /></g>;
    case 2: return <g fill="none" stroke={ink} strokeWidth="1.8"><rect x="34" y="42" width="14" height="10" rx="2.5" /><rect x="52" y="42" width="14" height="10" rx="2.5" /><path d="M48 46 H52" /></g>;
    case 3: return <g><rect x="33" y="41" width="15" height="10" rx="4" fill={ink} /><rect x="52" y="41" width="15" height="10" rx="4" fill={ink} /><path d="M48 45 H52" stroke={ink} strokeWidth="1.8" /><path d="M36 43 L40 43" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" /></g>;
    default: return null;
  }
}

export default function Flitzie({ cfg, size = 48 }: { cfg: AvatarConfig; size?: number }) {
  const c = { ...DEFAULT_CFG, ...cfg };
  const skin = SKIN[c.skin % SKIN.length], hair = HAIR_COLOR[c.hairColor % HAIR_COLOR.length], top = TOP_COLOR[c.topColor % TOP_COLOR.length];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="Charakter-Avatar" style={{ display: 'block' }}>
      <rect width="100" height="100" fill={BG[c.bg % BG.length]} />
      <Hair s={c.hair} col={hair} layer="back" />
      <rect x="44" y="62" width="12" height="14" fill={skin} />
      <path d="M12 100 Q14 77 36 74 L64 74 Q86 77 88 100Z" fill={top} />
      {c.top === 0 && <path d="M41 74 Q50 84 59 74Z" fill={skin} />}
      {c.top === 1 && <g><path d="M43 74 Q50 80 57 74Z" fill={skin} /><path d="M32 78 Q50 96 68 78" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="3" /><path d="M45 85 V97 M55 85 V97" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" /></g>}
      {c.top === 2 && <g><path d="M41 74 L50 87 L59 74Z" fill={skin} /><path d="M40 73 L50 87 L43 89Z" fill="#fff" /><path d="M60 73 L50 87 L57 89Z" fill="#fff" /></g>}
      {c.top === 3 && <path d="M40 74 L50 92 L60 74Z" fill={skin} />}
      <circle cx="29" cy="49" r="4.5" fill={skin} /><circle cx="71" cy="49" r="4.5" fill={skin} />
      <ellipse cx="50" cy="46" rx="21" ry="24" fill={skin} />
      <circle cx="35" cy="56" r="4" fill="#ff6b81" opacity=".18" /><circle cx="65" cy="56" r="4" fill="#ff6b81" opacity=".18" />
      <path d="M50 49 Q47.5 54 51 54" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="1.6" strokeLinecap="round" />
      <Eyes s={c.eyes} /><Brows s={c.brows} /><Mouth s={c.mouth} /><Glasses s={c.glasses} />
      <Hair s={c.hair} col={hair} layer="front" />
    </svg>
  );
}
