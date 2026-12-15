export interface Filter { n: string; c: string; o?: string }
export interface Overlay { css: string; blend: string; draw: (x: CanvasRenderingContext2D, W: number, H: number) => void }

const lin = (x: CanvasRenderingContext2D, W: number, H: number, y0: number, y1: number, a: string, b: string) => {
  const g = x.createLinearGradient(0, H * y0, 0, H * y1); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
};
export const OVERLAYS: Record<string, Overlay> = {
  vignette: {
    css: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,.6) 100%)', blend: 'normal',
    draw: (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.65); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = g; x.fillRect(0, 0, W, H); },
  },
  sunset: { css: 'linear-gradient(to top, rgba(255,110,50,.75), rgba(255,200,90,.1) 70%)', blend: 'soft-light', draw: (x, W, H) => lin(x, W, H, 1, 0.3, 'rgba(255,110,50,.75)', 'rgba(255,200,90,.1)') },
  neon: { css: 'linear-gradient(135deg, rgba(255,0,200,.55), rgba(0,200,255,.55))', blend: 'overlay', draw: (x, W, H) => { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,0,200,.55)'); g.addColorStop(1, 'rgba(0,200,255,.55)'); x.fillStyle = g; x.fillRect(0, 0, W, H); } },
  dream: { css: 'linear-gradient(to bottom, rgba(255,170,220,.45), rgba(170,200,255,.3))', blend: 'screen', draw: (x, W, H) => lin(x, W, H, 0, 1, 'rgba(255,170,220,.45)', 'rgba(170,200,255,.3)') },
  ice: { css: 'linear-gradient(to bottom, rgba(120,200,255,.45), rgba(220,240,255,.15))', blend: 'soft-light', draw: (x, W, H) => lin(x, W, H, 0, 1, 'rgba(120,200,255,.45)', 'rgba(220,240,255,.15)') },
};
export const FILTERS: Filter[] = [
  { n: 'Normal', c: 'none' },
  { n: 'Warm', c: 'sepia(.35) saturate(1.5) hue-rotate(-10deg)' },
  { n: 'Kühl', c: 'hue-rotate(160deg) saturate(1.2)' },
  { n: 'S/W', c: 'grayscale(1)' },
  { n: 'Noir', c: 'grayscale(1) contrast(1.4) brightness(.9)', o: 'vignette' },
  { n: 'Pop', c: 'contrast(1.25) saturate(1.9)' },
  { n: 'Vivid', c: 'saturate(2.1) contrast(1.1)' },
  { n: 'Retro', c: 'sepia(.8) contrast(.9) brightness(1.05)' },
  { n: 'Film', c: 'sepia(.25) contrast(1.15) saturate(.9)', o: 'vignette' },
  { n: 'Fade', c: 'contrast(.85) brightness(1.1) saturate(.8)' },
  { n: 'Sunset', c: 'sepia(.35) saturate(1.5) hue-rotate(-20deg)', o: 'sunset' },
  { n: 'Gold', c: 'sepia(.7) saturate(1.8) brightness(1.05)' },
  { n: 'Neon', c: 'saturate(1.8) contrast(1.2) hue-rotate(260deg)', o: 'neon' },
  { n: 'Traum', c: 'brightness(1.1) blur(.6px) saturate(1.3)', o: 'dream' },
  { n: 'Eis', c: 'hue-rotate(180deg) saturate(.9) brightness(1.1)', o: 'ice' },
  { n: 'Kontrast', c: 'contrast(1.5) saturate(1.2)' },
];
export const STICKERS = ['😎', '🔥', '💛', '✨', '🎉', '👻', '🍕', '🌈', '⭐', '💯', '🥳', '🫶'];
