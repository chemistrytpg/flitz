import { OVERLAYS } from './filters';

export function demoImage(): string {
  const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 720, 1280);
  g.addColorStop(0, '#ff9a9e'); g.addColorStop(.5, '#fad0c4'); g.addColorStop(1, '#a18cd1');
  x.fillStyle = g; x.fillRect(0, 0, 720, 1280);
  x.textAlign = 'center'; x.font = '280px serif'; x.fillText('📸', 360, 700);
  x.fillStyle = '#fff'; x.font = '700 56px system-ui, sans-serif'; x.fillText('Demo-Foto', 360, 860);
  return c.toDataURL('image/jpeg', .85);
}

export async function bake(src: string, filter: string, text: string, stickers: string[], overlay?: string): Promise<string> {
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const W = 720, H = 1280;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
  if (filter === 'none' || supportsCtxFilter()) { x.filter = filter; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); x.filter = 'none'; }
  else { x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); applyFilterJs(x, W, H, filter); } // Safari/iOS kennen ctx.filter nicht
  const ov = overlay ? OVERLAYS[overlay] : null;
  if (ov) { x.globalCompositeOperation = ov.blend as GlobalCompositeOperation; ov.draw(x, W, H); x.globalCompositeOperation = 'source-over'; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '88px serif';
  stickers.forEach((e, i) => x.fillText(e, W / 2 + (i - (stickers.length - 1) / 2) * 110, H * .16));
  if (text) {
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, H * .62 - 40, W, 80);
    x.fillStyle = '#fff'; x.font = '700 40px system-ui, sans-serif'; x.fillText(text, W / 2, H * .62, W - 60);
  }
  return c.toDataURL('image/jpeg', .8);
}

export async function squareThumb(file: Blob, size: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(img.width, img.height);
    const c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
    return await new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}

export async function fitImage(file: Blob, max: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); if (!x) throw new Error('canvas');
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}

export async function fitBlob(file: Blob, max: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); if (!x) throw new Error('canvas');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}

let ctxFilterOk: boolean | null = null;
function supportsCtxFilter(): boolean {
  if (ctxFilterOk !== null) return ctxFilterOk;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d')!; x.filter = 'invert(1)'; x.fillStyle = '#000'; x.fillRect(0, 0, 1, 1);
    ctxFilterOk = x.getImageData(0, 0, 1, 1).data[0] > 200;
  } catch { ctxFilterOk = false; }
  return ctxFilterOk;
}

type M3 = [number, number, number, number, number, number, number, number, number];
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
// Rechnet die CSS-Filterfunktionen (grayscale, sepia, saturate, hue-rotate, contrast, brightness) nach der Filter-Effects-Spezifikation nach.
export function applyFilterJs(x: CanvasRenderingContext2D, W: number, H: number, filter: string) {
  const ops: [string, number][] = [];
  for (const m of filter.matchAll(/([a-z-]+)\(([^)]*)\)/g)) { const v = parseFloat(m[2]); ops.push([m[1], Number.isNaN(v) ? 1 : v]); }
  const steps: ((rgb: [number, number, number]) => void)[] = [];
  const mat = (k: M3) => steps.push(c => { const [r, g, b] = c; c[0] = clamp(k[0] * r + k[1] * g + k[2] * b); c[1] = clamp(k[3] * r + k[4] * g + k[5] * b); c[2] = clamp(k[6] * r + k[7] * g + k[8] * b); });
  for (const [op, v] of ops) {
    if (op === 'grayscale') { const a = 1 - Math.min(1, v); mat([0.2126 + 0.7874 * a, 0.7152 - 0.7152 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 + 0.2848 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 - 0.7152 * a, 0.0722 + 0.9278 * a]); }
    else if (op === 'sepia') { const a = 1 - Math.min(1, v); mat([0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a]); }
    else if (op === 'saturate') mat([0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v]);
    else if (op === 'hue-rotate') { const r = (v * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); mat([0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]); }
    else if (op === 'contrast') steps.push(c => { c[0] = clamp((c[0] - 127.5) * v + 127.5); c[1] = clamp((c[1] - 127.5) * v + 127.5); c[2] = clamp((c[2] - 127.5) * v + 127.5); });
    else if (op === 'brightness') steps.push(c => { c[0] = clamp(c[0] * v); c[1] = clamp(c[1] * v); c[2] = clamp(c[2] * v); });
  }
  if (!steps.length) return;
  const img = x.getImageData(0, 0, W, H), d = img.data, px: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) {
    px[0] = d[i]; px[1] = d[i + 1]; px[2] = d[i + 2];
    for (const st of steps) st(px);
    d[i] = px[0]; d[i + 1] = px[1]; d[i + 2] = px[2];
  }
  x.putImageData(img, 0, 0);
}

export function downloadImage(src: string, name = 'flitz.jpg') {
  const a = document.createElement('a'); a.href = src; a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
