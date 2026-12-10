export default function Avatar({ f, size = 48 }: { f: { emoji: string; color: string }; size?: number }) {
  return (
    <div className="flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: f.color, fontSize: size * 0.5 }}>
      {f.emoji}
    </div>
  );
}
