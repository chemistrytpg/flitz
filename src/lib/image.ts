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

export async function bake(src: string, filter: string, text: string, stickers: string[]): Promise<string> {
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const W = 720, H = 1280;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
  x.filter = filter; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); x.filter = 'none'; // ctx.filter: Chrome/Firefox/Edge
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '88px serif';
  stickers.forEach((e, i) => x.fillText(e, W / 2 + (i - (stickers.length - 1) / 2) * 110, H * .16));
  if (text) {
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, H * .62 - 40, W, 80);
    x.fillStyle = '#fff'; x.font = '700 40px system-ui, sans-serif'; x.fillText(text, W / 2, H * .62, W - 60);
  }
  return c.toDataURL('image/jpeg', .8);
}
