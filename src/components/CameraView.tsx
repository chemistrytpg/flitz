import { useEffect, useRef, useState } from 'react';
import { Bookmark, Download, ImagePlus, Images, Send, SwitchCamera, Type, X, Zap, ZapOff, Smile, CameraOff } from 'lucide-react';
import { FILTERS, OVERLAYS, STICKERS } from '../lib/filters';
import { bake, demoImage, fitImage } from '../lib/image';
import { useStore } from '../store';
import MemoriesModal from './MemoriesModal';
import SendModal from './SendModal';

interface Props { active: boolean; onSent: () => void; onEditing: (v: boolean) => void }

export default function CameraView({ active, onSent, onEditing }: Props) {
  const { saveMemory } = useStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [flashAnim, setFlashAnim] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [fi, setFi] = useState(0);
  const [text, setText] = useState('');
  const [textOpen, setTextOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [stickers, setStickers] = useState<string[]>([]);
  const [baked, setBaked] = useState<string | null>(null);
  const [toast, setToast] = useState(false);
  const [camErr, setCamErr] = useState<string | null>(null);
  const [memOpen, setMemOpen] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const filter = FILTERS[fi].c;
  const ovKey = FILTERS[fi].o;
  const ov = ovKey ? OVERLAYS[ovKey] : null;
  const ovStyle = ov ? { background: ov.css, mixBlendMode: ov.blend as 'normal' } : undefined;

  useEffect(() => { onEditing(!!shot); }, [shot]);

  useEffect(() => {
    if (!active || shot) return;
    let stream: MediaStream | undefined; let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setError('Kamera nicht verfügbar. Nutze HTTPS oder localhost.'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1920 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        setError(null);
        const v = videoRef.current;
        if (v) { v.srcObject = stream; await v.play().catch(() => {}); setLive(true); }
      } catch { setLive(false); setError('Kein Kamerazugriff. Erlaube die Kamera oder lade ein Bild hoch.'); }
    })();
    return () => { cancelled = true; setLive(false); stream?.getTracks().forEach(t => t.stop()); };
  }, [active, facing, shot]);

  const capture = () => {
    if (flash) { setFlashAnim(true); setTimeout(() => setFlashAnim(false), 220); }
    const v = videoRef.current;
    if (!live || !v || !v.videoWidth) { setShot(demoImage()); return; }
    try {
      const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
      const c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      const x = c.getContext('2d'); if (!x) throw new Error('canvas');
      if (facing === 'user') { x.translate(c.width, 0); x.scale(-1, 1); }
      x.drawImage(v, 0, 0, c.width, c.height);
      setShot(c.toDataURL('image/jpeg', 0.85));
    } catch { setCamErr('Die Aufnahme ist fehlgeschlagen. Versuche es erneut oder lade ein Bild hoch.'); }
  };
  const upload = async (file?: File) => {
    if (!file) return;
    try { setShot(await fitImage(file, 1280)); } catch { setCamErr('Dieses Bild kann nicht gelesen werden. Nutze JPG oder PNG.'); }
  };
  const discard = () => { setShot(null); setText(''); setStickers([]); setTextOpen(false); setStickerOpen(false); };
  const send = async () => { try { setBaked(await bake(shot!, filter, text, stickers, ovKey)); } catch { setCamErr('Das Foto konnte nicht verarbeitet werden. Versuche es erneut.'); } };
  const download = async () => {
    try { const a = document.createElement('a'); a.href = await bake(shot!, filter, text, stickers, ovKey); a.download = 'flitz.jpg'; a.click(); } catch { setCamErr('Speichern fehlgeschlagen.'); }
  };

  const chips = (
    <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
      {FILTERS.map((f, i) => (
        <button key={f.n} onClick={() => setFi(i)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold backdrop-blur transition ${i === fi ? 'bg-snap text-neutral-900' : 'bg-black/40 text-white'}`}>{f.n}</button>
      ))}
    </div>
  );
  const toMemory = async () => {
    try { const e = await saveMemory(await bake(shot!, filter, text, stickers, ovKey)); setInfo(e ?? 'In Erinnerungen gespeichert ✓'); setTimeout(() => setInfo(null), 2500); }
    catch { setCamErr('Speichern fehlgeschlagen.'); }
  };
  const round = 'flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition active:scale-90';

  return (
    <div className="relative h-full w-full overflow-hidden bg-neutral-900 text-white">
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      {!shot && (
        <>
          <video ref={videoRef} playsInline muted style={{ filter }} className={`absolute inset-0 h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''} ${live ? '' : 'invisible'}`} />
          {ov && live && <div className="pointer-events-none absolute inset-0" style={ovStyle} />}
          {!live && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-neutral-800 to-neutral-950 px-10 text-center">
              <CameraOff className="h-12 w-12 text-snap" />
              <p className="text-sm text-neutral-300">{error ?? 'Kamera wird gestartet …'}</p>
              {error && (
                <div className="flex gap-2">
                  <button onClick={() => fileRef.current?.click()} className="rounded-full bg-snap px-4 py-2 text-sm font-bold text-neutral-900">Bild hochladen</button>
                  <button onClick={() => setShot(demoImage())} className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold">Demo-Foto</button>
                </div>
              )}
            </div>
          )}
          <div className="absolute right-4 top-16 z-10 flex flex-col gap-3">
            <button aria-label="Kamera wechseln" onClick={() => setFacing(f => (f === 'user' ? 'environment' : 'user'))} className={round}><SwitchCamera className="h-5 w-5" /></button>
            <button aria-label="Blitz" aria-pressed={flash} onClick={() => setFlash(f => !f)} className={`${round} ${flash ? '!bg-snap !text-neutral-900' : ''}`}>{flash ? <Zap className="h-5 w-5" /> : <ZapOff className="h-5 w-5" />}</button>
          </div>
          <div className="absolute inset-x-0 bottom-20 z-10 flex flex-col gap-4">
            {chips}
            <div className="flex items-center justify-center gap-10">
              <button aria-label="Bild hochladen" onClick={() => fileRef.current?.click()} className={round}><ImagePlus className="h-5 w-5" /></button>
              <button aria-label="Foto aufnehmen" onClick={capture} className="h-20 w-20 rounded-full border-[5px] border-white bg-white/20 transition active:scale-90" />
              <button aria-label="Erinnerungen" onClick={() => setMemOpen(true)} className={round}><Images className="h-5 w-5" /></button>
            </div>
          </div>
        </>
      )}
      {shot && (
        <div className="absolute inset-0 z-30 bg-black">
          <img src={shot} alt="Aufnahme" style={{ filter }} className="absolute inset-0 h-full w-full object-cover" />
          {ov && <div className="pointer-events-none absolute inset-0" style={ovStyle} />}
          {stickers.length > 0 && (
            <div className="absolute inset-x-0 top-[16%] flex -translate-y-1/2 justify-center gap-3 text-5xl">
              {stickers.map((s, i) => <button key={i} aria-label="Sticker entfernen" onClick={() => setStickers(a => a.filter((_, j) => j !== i))}>{s}</button>)}
            </div>
          )}
          {textOpen ? (
            <input autoFocus value={text} maxLength={60} onChange={e => setText(e.target.value)} onBlur={() => setTextOpen(false)} onKeyDown={e => e.key === 'Enter' && setTextOpen(false)}
              placeholder="Text eingeben" className="absolute inset-x-0 top-[62%] h-11 -translate-y-1/2 bg-black/55 px-4 text-center text-xl font-bold text-white outline-none placeholder:text-white/50" />
          ) : text ? (
            <button onClick={() => setTextOpen(true)} className="absolute inset-x-0 top-[62%] flex h-11 -translate-y-1/2 items-center justify-center bg-black/55 px-4 text-xl font-bold">{text}</button>
          ) : null}
          <button aria-label="Verwerfen" onClick={discard} className={`${round} absolute left-4 top-4`}><X className="h-5 w-5" /></button>
          <div className="absolute right-4 top-4 flex flex-col gap-3">
            <button aria-label="Text" onClick={() => setTextOpen(true)} className={round}><Type className="h-5 w-5" /></button>
            <button aria-label="Sticker" onClick={() => setStickerOpen(o => !o)} className={round}><Smile className="h-5 w-5" /></button>
            <button aria-label="Auf Gerät speichern" onClick={download} className={round}><Download className="h-5 w-5" /></button>
            <button aria-label="In Erinnerungen speichern" onClick={() => void toMemory()} className={round}><Bookmark className="h-5 w-5" /></button>
          </div>
          {stickerOpen && (
            <div className="absolute right-20 top-4 flex max-w-[60%] animate-pop flex-wrap gap-1 rounded-2xl bg-black/60 p-2 text-3xl backdrop-blur">
              {STICKERS.map(s => <button key={s} onClick={() => stickers.length < 4 && setStickers(a => [...a, s])} className="rounded-lg p-1 hover:bg-white/20">{s}</button>)}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-6 flex flex-col gap-4">
            {chips}
            <div className="flex justify-end px-4">
              <button onClick={send} className="flex items-center gap-2 rounded-full bg-snap px-6 py-3 font-extrabold text-neutral-900 shadow-lg transition active:scale-95"><Send className="h-5 w-5" /> Senden an</button>
            </div>
          </div>
        </div>
      )}
      {flashAnim && <div className="pointer-events-none absolute inset-0 z-20 animate-fade bg-white" />}
      {baked && <SendModal image={baked} onClose={() => setBaked(null)} onDone={() => { setBaked(null); discard(); setToast(true); setTimeout(() => setToast(false), 1800); onSent(); }} />}
      {camErr && <div role="alert" onClick={() => setCamErr(null)} className="absolute inset-x-4 top-16 z-40 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-lg">{camErr}</div>}
      {info && <div role="status" className="absolute left-1/2 top-16 z-40 -translate-x-1/2 animate-pop rounded-full bg-white px-4 py-2 text-sm font-bold text-neutral-900">{info}</div>}
      {memOpen && <MemoriesModal onClose={() => setMemOpen(false)} />}
      {toast && <div className="absolute left-1/2 top-16 z-40 -translate-x-1/2 animate-pop rounded-full bg-snap px-4 py-2 text-sm font-bold text-neutral-900">Gesendet ✓</div>}
    </div>
  );
}
