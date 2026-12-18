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
  x.filter = filter; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); x.filter = 'none'; // ctx.filter: Chrome/Firefox/Edge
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
