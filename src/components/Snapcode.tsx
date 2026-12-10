function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export default function Snapcode({ username }: { username: string }) {
  const r = rng([...username].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7));
  const N = 13, cs = 196 / N, dots: JSX.Element[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - 6, y - 6);
    if (d < 2.7 || d > 6.4 || r() > 0.55) continue;
    dots.push(<circle key={`${x}-${y}`} cx={(x + 0.5) * cs} cy={(y + 0.5) * cs} r={cs * 0.3} fill="#111" />);
  }
  return (
    <svg viewBox="0 0 196 196" className="h-52 w-52 drop-shadow" role="img" aria-label={`Snapcode für ${username}`}>
      <rect width="196" height="196" rx="30" fill="#FFFC00" />
      <circle cx="98" cy="98" r="40" fill="#fff" stroke="#111" strokeWidth="4" />
      <text x="98" y="98" fontSize="44" textAnchor="middle" dominantBaseline="central">⚡</text>
      {dots}
    </svg>
  );
}
