import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import Avatar from './components/Avatar';
import { beep } from './lib/sound';
import { sb } from './services/supabase';
import { useStore } from './store';
import type { Friend } from './types';

type Phase = 'idle' | 'calling' | 'incoming' | 'connecting' | 'active';
interface Sig { id: string; from_id: string; to_id: string; kind: 'offer' | 'answer' | 'ice' | 'end'; call_id: string; payload: { sdp?: string; video?: boolean; reason?: string } & RTCIceCandidateInit; created_at: string }
interface CallApi { phase: Phase; start(peer: Friend, video: boolean): Promise<void> }

const Ctx = createContext<CallApi | null>(null);
export const useCall = () => { const c = useContext(Ctx); if (!c) throw new Error('CallProvider fehlt'); return c; };

const env = import.meta.env as Record<string, string | undefined>;
const ICE: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  ...(env.VITE_TURN_URL ? [{ urls: env.VITE_TURN_URL.split(',').map(u => u.trim()), username: env.VITE_TURN_USERNAME, credential: env.VITE_TURN_CREDENTIAL }] : []),
];
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function CallProvider({ children }: { children: ReactNode }) {
  const { me, friends, sendText } = useStore();
  const [phase, setPhase] = useState<Phase>('idle');
  const [peer, setPeer] = useState<Friend | null>(null);
  const [video, setVideo] = useState(false);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const [slow, setSlow] = useState(false);
  const [iceState, setIceState] = useState('');
  const [, force] = useState(0);
  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const remote = useRef<MediaStream | null>(null);
  const callId = useRef('');
  const role = useRef<'caller' | 'callee'>('caller');
  const offer = useRef<string | null>(null);
  const ice = useRef<RTCIceCandidateInit[]>([]);        // empfangene Kandidaten, die auf die Remote-Beschreibung warten
  const early = useRef(new Map<string, RTCIceCandidateInit[]>()); // Kandidaten, die vor dem Angebot ankamen
  const outIce = useRef<RTCIceCandidateInit[]>([]);      // eigene Kandidaten, die auf das Senden von Angebot/Antwort warten
  const ready = useRef(false);
  const startedAt = useRef(0);
  const ring = useRef<number>();
  const timer = useRef<number>();
  const peerRef = useRef<Friend | null>(null);
  const videoRef = useRef(false); videoRef.current = video;
  const phaseRef = useRef<Phase>('idle'); phaseRef.current = phase;
  const friendsRef = useRef(friends); friendsRef.current = friends;
  const rv = useRef<HTMLVideoElement>(null);
  const lv = useRef<HTMLVideoElement>(null);

  const notify = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(null), 4500); };
  const signal = (to: string, kind: Sig['kind'], payload: unknown = {}) =>
    sb.from('call_signals').insert({ from_id: me.id, to_id: to, kind, call_id: callId.current, payload });
  // Eigene ICE-Kandidaten erst senden, wenn Angebot bzw. Antwort beim Partner angekommen ist (sonst gehen sie verloren).
  const sendIce = (to: string, c: RTCIceCandidateInit) => { if (ready.current) void signal(to, 'ice', c); else outIce.current.push(c); };
  const flushIce = (to: string) => { ready.current = true; outIce.current.splice(0).forEach(c => void signal(to, 'ice', c)); };

  const cleanup = () => {
    window.clearInterval(ring.current); window.clearTimeout(timer.current);
    if (pc.current) { pc.current.onicecandidate = null; pc.current.ontrack = null; pc.current.onconnectionstatechange = null; pc.current.oniceconnectionstatechange = null; pc.current.close(); }
    pc.current = null;
    local.current?.getTracks().forEach(t => t.stop());
    local.current = null; remote.current = null; ice.current = []; outIce.current = []; ready.current = false; offer.current = null; callId.current = ''; peerRef.current = null;
    setPhase('idle'); setPeer(null); setMuted(false); setCamOff(false); setSecs(0); setSlow(false); setIceState('');
  };
  // Beendet den Anruf. Nur die anrufende Seite schreibt einen Eintrag in den Chat.
  const finish = (text: string | null, o: { reason?: string; sendEnd?: boolean; log?: string } = {}) => {
    const p = peerRef.current;
    if (p && o.sendEnd) void signal(p.id, 'end', { reason: o.reason });
    if (p && o.log && role.current === 'caller') sendText(p.id, o.log);
    cleanup();
    if (text) notify(text);
  };
  const duration = () => fmt(Math.max(0, Math.round((Date.now() - startedAt.current) / 1000)));
  const icon = (v: boolean) => (v ? '📹' : '📞');

  const connected = () => {
    if (phaseRef.current === 'active') return;
    phaseRef.current = 'active'; startedAt.current = Date.now();
    window.clearInterval(ring.current); window.clearTimeout(timer.current); setPhase('active');
  };
  const createPc = (peerId: string) => {
    const c = new RTCPeerConnection({ iceServers: ICE, iceCandidatePoolSize: 2 });
    c.onicecandidate = e => { if (e.candidate) sendIce(peerId, e.candidate.toJSON()); };
    c.ontrack = e => { remote.current = e.streams[0] ?? new MediaStream([e.track]); force(n => n + 1); };
    c.oniceconnectionstatechange = () => {
      setIceState(c.iceConnectionState);
      if (c.iceConnectionState === 'connected' || c.iceConnectionState === 'completed') connected();
      else if (c.iceConnectionState === 'failed') finish('Verbindung fehlgeschlagen (Netzwerk blockiert direkte Verbindungen).', { sendEnd: true, log: `${icon(videoRef.current)} Anruf fehlgeschlagen` });
    };
    c.onconnectionstatechange = () => { if (c.connectionState === 'connected') connected(); };
    pc.current = c; return c;
  };
  const getMedia = async (wantVideo: boolean) => {
    try { return await navigator.mediaDevices.getUserMedia({ audio: true, video: wantVideo ? { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } : false }); }
    catch { notify(wantVideo ? 'Kamera oder Mikrofon nicht erlaubt.' : 'Mikrofon nicht erlaubt.'); return null; }
  };

  const start = async (p: Friend, wantVideo: boolean) => {
    if (phaseRef.current !== 'idle') return;
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') { notify('Anrufe werden von diesem Browser nicht unterstützt.'); return; }
    const stream = await getMedia(wantVideo); if (!stream) return;
    role.current = 'caller'; callId.current = crypto.randomUUID(); local.current = stream; peerRef.current = p; ready.current = false; outIce.current = [];
    setPeer(p); setVideo(wantVideo); setPhase('calling');
    try {
      const c = createPc(p.id); stream.getTracks().forEach(t => c.addTrack(t, stream));
      const o = await c.createOffer(); await c.setLocalDescription(o);
      const { error } = await signal(p.id, 'offer', { sdp: o.sdp, video: wantVideo });
      if (error) throw error;
      flushIce(p.id);
    } catch { finish('Anruf nicht möglich. Wurde die Datenbank-Migration für Anrufe ausgeführt?'); return; }
    ring.current = window.setInterval(() => beep(), 2200);
    timer.current = window.setTimeout(() => finish('Keine Antwort.', { sendEnd: true, reason: 'timeout', log: `${icon(wantVideo)} Verpasster Anruf` }), 45000);
  };

  const accept = async () => {
    const p = peerRef.current, sdp = offer.current; if (!p || !sdp) return;
    window.clearInterval(ring.current); window.clearTimeout(timer.current);
    const stream = await getMedia(videoRef.current);
    if (!stream) { finish(null, { sendEnd: true, reason: 'declined' }); return; }
    local.current = stream; setPhase('connecting'); ready.current = false;
    try {
      const c = createPc(p.id); stream.getTracks().forEach(t => c.addTrack(t, stream));
      await c.setRemoteDescription({ type: 'offer', sdp });
      for (const cand of ice.current) await c.addIceCandidate(cand).catch(() => {});
      ice.current = [];
      const a = await c.createAnswer(); await c.setLocalDescription(a);
      const { error } = await signal(p.id, 'answer', { sdp: a.sdp });
      if (error) throw error;
      flushIce(p.id);
    } catch { finish('Verbindung konnte nicht aufgebaut werden.', { sendEnd: true }); }
  };
  const decline = () => finish(null, { sendEnd: true, reason: 'declined' });
  const hangup = () => {
    if (phaseRef.current === 'active') finish(`Anruf beendet (${duration()}).`, { sendEnd: true, log: `${icon(video)} Anruf · ${duration()}` });
    else finish(null, { sendEnd: true, reason: 'cancelled', log: `${icon(video)} Verpasster Anruf` });
  };

  const handle = async (s: Sig) => {
    if (Date.now() - Date.parse(s.created_at) > 60000) return; // alte Signale ignorieren
    const p = friendsRef.current.find(f => f.id === s.from_id);
    if (!p) return;
    if (s.kind === 'offer') {
      if (phaseRef.current !== 'idle') { await sb.from('call_signals').insert({ from_id: me.id, to_id: s.from_id, kind: 'end', call_id: s.call_id, payload: { reason: 'busy' } }); return; }
      role.current = 'callee'; callId.current = s.call_id; peerRef.current = p; offer.current = s.payload.sdp ?? null;
      ice.current = early.current.get(s.call_id) ?? []; early.current.delete(s.call_id);
      setPeer(p); setVideo(!!s.payload.video); setPhase('incoming');
      ring.current = window.setInterval(() => beep(), 1500);
      timer.current = window.setTimeout(() => cleanup(), 45000);
      return;
    }
    if (s.kind === 'ice' && s.call_id !== callId.current) { // Kandidat kam vor dem Angebot an: aufheben
      if (early.current.size > 20) early.current.clear();
      early.current.set(s.call_id, [...(early.current.get(s.call_id) ?? []), s.payload]);
      return;
    }
    if (s.call_id !== callId.current) return;
    if (s.kind === 'ice') {
      const c = pc.current;
      if (c?.remoteDescription) await c.addIceCandidate(s.payload).catch(() => {}); else ice.current.push(s.payload);
    } else if (s.kind === 'answer') {
      const c = pc.current; if (!c || !s.payload.sdp) return;
      await c.setRemoteDescription({ type: 'answer', sdp: s.payload.sdp });
      for (const cand of ice.current) await c.addIceCandidate(cand).catch(() => {});
      ice.current = []; setPhase(ph => (ph === 'active' ? ph : 'connecting'));
    } else if (s.kind === 'end') {
      const r = s.payload.reason, wasActive = phaseRef.current === 'active', v = videoRef.current;
      if (wasActive) finish(`Anruf beendet (${duration()}).`, { log: `${icon(v)} Anruf · ${duration()}` });
      else if (r === 'declined') finish('Anruf abgelehnt.', { log: `${icon(v)} Anruf abgelehnt` });
      else if (r === 'busy') finish(`${p.name} ist gerade besetzt.`, { log: `${icon(v)} Besetzt` });
      else finish(role.current === 'callee' ? `Verpasster Anruf von ${p.name}.` : 'Anruf beendet.');
    }
  };
  const handleRef = useRef(handle); handleRef.current = handle;

  useEffect(() => {
    const ch = sb.channel(`calls-${me.id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `to_id=eq.${me.id}` }, payload => { void handleRef.current(payload.new as Sig); }).subscribe();
    return () => { sb.removeChannel(ch); cleanup(); };
  }, [me.id]);
  useEffect(() => {
    if (phase !== 'active') return;
    const t = window.setInterval(() => setSecs(Math.round((Date.now() - startedAt.current) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, [phase]);
  // Wächter: bleibt die Verbindung hängen, Hinweis zeigen und nach 40 s sauber abbrechen
  useEffect(() => {
    if (phase !== 'connecting') { setSlow(false); return; }
    const a = window.setTimeout(() => setSlow(true), 10000);
    const b = window.setTimeout(() => { if (phaseRef.current === 'connecting') finish('Verbindung konnte nicht hergestellt werden. Vermutlich blockiert ein Netzwerk direkte Verbindungen (TURN-Server nötig).', { sendEnd: true, log: `${icon(videoRef.current)} Anruf fehlgeschlagen` }); }, 40000);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [phase]);
  useEffect(() => {
    if (rv.current && rv.current.srcObject !== remote.current) { rv.current.srcObject = remote.current; void rv.current.play().catch(() => {}); }
    if (lv.current && lv.current.srcObject !== local.current) lv.current.srcObject = local.current;
  });

  const toggleMic = () => { local.current?.getAudioTracks().forEach(t => { t.enabled = muted; }); setMuted(m => !m); };
  const toggleCam = () => { local.current?.getVideoTracks().forEach(t => { t.enabled = camOff; }); setCamOff(c => !c); };
  const showRemote = video && phase === 'active';
  const status = phase === 'calling' ? 'Ruft an …' : phase === 'incoming' ? (video ? 'Videoanruf' : 'Sprachanruf') : phase === 'connecting' ? 'Verbinde …' : fmt(secs);
  const round = 'flex h-14 w-14 items-center justify-center rounded-full transition active:scale-90';

  return (
    <Ctx.Provider value={{ phase, start }}>
      {children}
      {phase !== 'idle' && peer && createPortal(
        <div className="fixed inset-0 z-[95] flex justify-center bg-black/70 md:items-center md:p-6" role="dialog" aria-modal="true" aria-label="Anruf">
          <div className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden bg-neutral-950 text-white md:h-[min(860px,100%)] md:rounded-[34px]">
            <video ref={rv} autoPlay playsInline className={`absolute inset-0 h-full w-full object-cover ${showRemote ? '' : 'invisible'}`} />
            {video && phase !== 'incoming' && <video ref={lv} muted autoPlay playsInline className={`absolute right-4 top-4 z-10 h-36 w-24 -scale-x-100 rounded-2xl object-cover ring-2 ring-white/40 ${camOff ? 'opacity-30' : ''}`} />}
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
              {!showRemote && <div className={phase === 'calling' || phase === 'incoming' ? 'animate-pulse' : ''}><Avatar f={peer} size={128} /></div>}
              <div className={showRemote ? 'absolute left-4 top-4 rounded-xl bg-black/40 px-3 py-1.5 text-left backdrop-blur' : ''}>
                <p className="text-2xl font-extrabold">{peer.name}</p>
                <p className="text-sm text-white/70" aria-live="polite">{status}</p>
                {phase === 'connecting' && iceState && <p className="mt-1 text-xs text-white/40">Netzwerk: {iceState}</p>}
              </div>
              {slow && phase === 'connecting' && <p role="status" className="max-w-xs rounded-xl bg-amber-500/20 px-3 py-2 text-xs text-amber-200">Das dauert ungewöhnlich lange. Eventuell blockiert dein oder das andere Netzwerk direkte Verbindungen. Teste es im selben WLAN oder richte einen TURN-Server ein.</p>}
            </div>
            <div className="relative z-10 flex items-center justify-center gap-6 pb-12 pt-4">
              {phase === 'incoming' ? (
                <>
                  <button onClick={decline} aria-label="Ablehnen" className={`${round} bg-red-600`}><PhoneOff /></button>
                  <button onClick={() => void accept()} aria-label="Annehmen" className={`${round} bg-emerald-500`}>{video ? <Video /> : <Phone />}</button>
                </>
              ) : (
                <>
                  <button onClick={toggleMic} aria-label={muted ? 'Mikrofon an' : 'Stummschalten'} aria-pressed={muted} className={`${round} ${muted ? 'bg-white text-neutral-900' : 'bg-white/15'}`}>{muted ? <MicOff /> : <Mic />}</button>
                  {video && <button onClick={toggleCam} aria-label={camOff ? 'Kamera an' : 'Kamera aus'} aria-pressed={camOff} className={`${round} ${camOff ? 'bg-white text-neutral-900' : 'bg-white/15'}`}>{camOff ? <VideoOff /> : <Video />}</button>}
                  <button onClick={hangup} aria-label="Auflegen" className={`${round} bg-red-600`}><PhoneOff /></button>
                </>
              )}
            </div>
          </div>
        </div>, document.body)}
      {msg && createPortal(<div role="status" className="fixed left-1/2 top-4 z-[96] max-w-[90vw] -translate-x-1/2 rounded-full bg-neutral-900 px-4 py-2 text-center text-sm font-semibold text-white shadow-xl">{msg}</div>, document.body)}
    </Ctx.Provider>
  );
}
