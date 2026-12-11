import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { seed } from './data/mock';
import { beep } from './lib/sound';
import { cloud, toMessage, type MsgRow } from './services/cloud';
import { storage } from './services/storage';
import { sb } from './services/supabase';
import type { AppState, Friend, Me, Message, Profile, Settings, SnapContent, StoryItem } from './types';

interface Store extends AppState {
  typing: Record<string, boolean>; notice: string | null; cloud: boolean; me: Me | null;
  setActiveChat(id: string | null): void;
  sendText(friendId: string, text: string): void;
  sendSnap(friendIds: string[], image: string, opts: { ephemeral: boolean; toStory: boolean }): void;
  openSnap(messageId: string): void;
  markRead(friendId: string): void;
  markStorySeen(authorId: string): void;
  addFriend(id: string): void;
  setLastSnap(image: string): void;
  updateSettings(p: Partial<Settings>): void;
  updateProfile(p: Partial<Profile>): void;
  reset(): void;
  searchUsers(q: string): Promise<Friend[]>;
  addCloudFriend(f: Friend): Promise<string | null>;
  blockUser(id: string): Promise<void>;
  reportUser(friendId: string, reason: string, details: string, msg?: Message): Promise<string | null>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const c = useContext(Ctx); if (!c) throw new Error('StoreProvider fehlt'); return c; };
const uid = () => Math.random().toString(36).slice(2, 10);
const REPLIES = ['Haha, stimmt 😂', 'Bin gleich da!', 'Mega Idee 🔥', 'Muss kurz weg, melde mich 👋', 'Oh nice!', 'Das glaub ich dir sofort 😄', 'Lass uns morgen telefonieren'];

export function StoreProvider({ me, children }: { me: Me | null; children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => me
    ? { ...seed, friends: [], suggestions: [], messages: [], stories: [], blocked: [], lastSnap: null, settings: storage.get('settings', seed.settings), profile: { name: me.displayName, username: me.username, score: me.score } }
    : { ...seed, ...storage.get<Partial<AppState>>('state', {}) });
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const ref = useRef(state); ref.current = state;
  const active = useRef<string | null>(null);
  const flash = (t: string) => { setNotice(t); window.setTimeout(() => setNotice(null), 3200); };

  useEffect(() => { if (me) storage.set('settings', state.settings); else storage.set('state', state); }, [state]);

  useEffect(() => {
    if (!me) return;
    const load = () => cloud.load(me.id).then(d => setState(s => ({ ...s, ...d })));
    load().catch(() => flash('Daten konnten nicht geladen werden.'));
    const ch = sb.channel(`inbox-${me.id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me.id}` }, payload => {
      const m = toMessage(payload.new as MsgRow, me.id);
      const from = ref.current.friends.find(f => f.id === m.friendId);
      if (!from) { load(); return; }
      const open = active.current === m.friendId;
      setState(s => ({ ...s, messages: [...s.messages, m], friends: s.friends.map(f => f.id === m.friendId ? { ...f, unread: !open && m.text ? f.unread + 1 : f.unread, newSnap: !open && !!m.snap ? true : f.newSnap } : f) }));
      if (ref.current.settings.sound) beep();
      if (!open && ref.current.settings.notifications) flash(`${from.name}: ${m.text ?? 'Neuer Snap'}`);
    }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [me?.id]);

  const scheduleReply = (friendId: string) => {
    setTyping(t => ({ ...t, [friendId]: true }));
    window.setTimeout(() => {
      setTyping(t => ({ ...t, [friendId]: false }));
      const text = REPLIES[Math.floor(Math.random() * REPLIES.length)];
      const open = active.current === friendId;
      const name = ref.current.friends.find(f => f.id === friendId)?.name ?? '';
      setState(s => ({
        ...s,
        messages: [...s.messages, { id: uid(), friendId, from: 'them', ts: Date.now(), text }],
        friends: s.friends.map(f => (f.id === friendId && !open ? { ...f, unread: f.unread + 1 } : f)),
      }));
      if (ref.current.settings.sound) beep();
      if (!open && ref.current.settings.notifications) flash(`${name}: ${text}`);
    }, 1600 + Math.random() * 1800);
  };

  const pushCloud = (friendId: string, p: { text?: string; image?: string; ephemeral?: boolean }) => {
    if (!me) return;
    const tmp = uid();
    const local: Message = { id: tmp, friendId, from: 'me', ts: Date.now(), text: p.text, snap: p.image ? { image: p.image, bg: '#111' } : undefined, ephemeral: p.ephemeral, opened: false };
    setState(s => ({ ...s, messages: [...s.messages, local] }));
    cloud.send(me.id, friendId, p).then(r => {
      if (typeof r === 'string') { setState(s => ({ ...s, messages: s.messages.filter(m => m.id !== tmp) })); flash(r); }
      else setState(s => ({ ...s, messages: s.messages.map(m => (m.id === tmp ? { ...m, id: r.id } : m)) }));
    });
  };

  const store: Store = {
    ...state, typing, notice, cloud: !!me, me,
    setActiveChat: id => { active.current = id; },
    sendText: (friendId, text) => {
      if (me) { pushCloud(friendId, { text }); return; }
      setState(s => ({ ...s, messages: [...s.messages, { id: uid(), friendId, from: 'me', ts: Date.now(), text }] }));
      scheduleReply(friendId);
    },
    sendSnap: (ids, image, opts) => {
      setState(s => {
        const now = Date.now(); const snap: SnapContent = { image, bg: '#111' };
        const msgs: Message[] = me ? [] : ids.map(friendId => ({ id: uid(), friendId, from: 'me', ts: now, snap, ephemeral: opts.ephemeral, opened: false }));
        let stories = s.stories;
        if (opts.toStory) {
          const it: StoryItem = { ...snap, id: uid(), ts: now };
          stories = stories.some(x => x.authorId === 'me')
            ? stories.map(x => (x.authorId === 'me' ? { ...x, items: [...x.items, it], seen: false } : x))
            : [{ authorId: 'me', items: [it], seen: false }, ...stories];
        }
        return {
          ...s, stories, lastSnap: image, messages: [...s.messages, ...msgs],
          friends: me ? s.friends : s.friends.map(f => (ids.includes(f.id) ? { ...f, streak: f.streak + 1 } : f)),
          profile: { ...s.profile, score: s.profile.score + ids.length * 3 + (opts.toStory ? 5 : 0) },
        };
      });
      if (me) {
        ids.forEach(id => pushCloud(id, { image, ephemeral: opts.ephemeral }));
        if (opts.toStory) cloud.addStory(me.id, image).then(e => e && flash('Story konnte nicht gespeichert werden.'));
        cloud.bumpScore(ids.length * 3 + (opts.toStory ? 5 : 0));
      } else ids.forEach(scheduleReply);
    },
    openSnap: id => { setState(s => ({ ...s, messages: s.messages.map(m => (m.id === id ? { ...m, opened: true } : m)) })); if (me) cloud.openMessage(id); },
    markRead: id => { setState(s => ({ ...s, friends: s.friends.map(f => (f.id === id ? { ...f, unread: 0, newSnap: false } : f)) })); if (me) cloud.markRead(id); },
    markStorySeen: id => setState(s => ({ ...s, stories: s.stories.map(x => (x.authorId === id ? { ...x, seen: true } : x)) })),
    addFriend: id => setState(s => {
      const f = s.suggestions.find(x => x.id === id);
      return f ? { ...s, suggestions: s.suggestions.filter(x => x.id !== id), friends: [...s.friends, f] } : s;
    }),
    setLastSnap: image => setState(s => ({ ...s, lastSnap: image })),
    updateSettings: p => setState(s => ({ ...s, settings: { ...s.settings, ...p } })),
    updateProfile: p => setState(s => ({ ...s, profile: { ...s.profile, ...p } })),
    reset: () => { storage.remove('state'); setState(seed); },
    searchUsers: q => (me ? cloud.search(q, me.id) : Promise.resolve([])),
    addCloudFriend: async f => {
      const err = await cloud.addFriend(f.id);
      if (!err) setState(s => ({ ...s, friends: s.friends.some(x => x.id === f.id) ? s.friends : [...s.friends, f] }));
      return err;
    },
    blockUser: async id => {
      if (me) await cloud.block(id);
      setState(s => ({ ...s, blocked: [...s.blocked, id], friends: s.friends.filter(f => f.id !== id), messages: s.messages.filter(m => m.friendId !== id) }));
      flash('Nutzer blockiert.');
    },
    reportUser: async (friendId, reason, details, m) => {
      if (me) return cloud.report(me.id, friendId, reason, details, m);
      storage.set('reports', [...storage.get<unknown[]>('reports', []), { friendId, reason, details, text: m?.text, ts: Date.now() }]);
      return null;
    },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
