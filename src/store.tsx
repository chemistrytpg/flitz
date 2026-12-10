import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { seed } from './data/mock';
import { beep } from './lib/sound';
import { storage } from './services/storage';
import type { AppState, Message, Profile, Settings, SnapContent, StoryItem } from './types';

interface Store extends AppState {
  typing: Record<string, boolean>;
  notice: string | null;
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
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const c = useContext(Ctx); if (!c) throw new Error('StoreProvider fehlt'); return c; };
const uid = () => Math.random().toString(36).slice(2, 10);
const REPLIES = ['Haha, stimmt 😂', 'Bin gleich da!', 'Mega Idee 🔥', 'Muss kurz weg, melde mich 👋', 'Oh nice!', 'Das glaub ich dir sofort 😄', 'Lass uns morgen telefonieren'];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({ ...seed, ...storage.get<Partial<AppState>>('state', {}) }));
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const ref = useRef(state); ref.current = state;
  const active = useRef<string | null>(null);
  useEffect(() => { storage.set('state', state); }, [state]);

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
      if (!open && ref.current.settings.notifications) { setNotice(`${name}: ${text}`); window.setTimeout(() => setNotice(null), 3200); }
    }, 1600 + Math.random() * 1800);
  };

  const store: Store = {
    ...state, typing, notice,
    setActiveChat: id => { active.current = id; },
    sendText: (friendId, text) => {
      setState(s => ({ ...s, messages: [...s.messages, { id: uid(), friendId, from: 'me', ts: Date.now(), text }] }));
      scheduleReply(friendId);
    },
    sendSnap: (ids, image, opts) => {
      setState(s => {
        const now = Date.now(); const snap: SnapContent = { image, bg: '#111' };
        const msgs: Message[] = ids.map(friendId => ({ id: uid(), friendId, from: 'me', ts: now, snap, ephemeral: opts.ephemeral, opened: false }));
        let stories = s.stories;
        if (opts.toStory) {
          const it: StoryItem = { ...snap, id: uid(), ts: now };
          stories = stories.some(x => x.authorId === 'me')
            ? stories.map(x => (x.authorId === 'me' ? { ...x, items: [...x.items, it], seen: false } : x))
            : [{ authorId: 'me', items: [it], seen: false }, ...stories];
        }
        return {
          ...s, stories, lastSnap: image, messages: [...s.messages, ...msgs],
          friends: s.friends.map(f => (ids.includes(f.id) ? { ...f, streak: f.streak + 1 } : f)),
          profile: { ...s.profile, score: s.profile.score + ids.length * 3 + (opts.toStory ? 5 : 0) },
        };
      });
      ids.forEach(scheduleReply);
    },
    openSnap: id => setState(s => ({ ...s, messages: s.messages.map(m => (m.id === id ? { ...m, opened: true } : m)) })),
    markRead: id => setState(s => ({ ...s, friends: s.friends.map(f => (f.id === id ? { ...f, unread: 0, newSnap: false } : f)) })),
    markStorySeen: id => setState(s => ({ ...s, stories: s.stories.map(x => (x.authorId === id ? { ...x, seen: true } : x)) })),
    addFriend: id => setState(s => {
      const f = s.suggestions.find(x => x.id === id);
      return f ? { ...s, suggestions: s.suggestions.filter(x => x.id !== id), friends: [...s.friends, f] } : s;
    }),
    setLastSnap: image => setState(s => ({ ...s, lastSnap: image })),
    updateSettings: p => setState(s => ({ ...s, settings: { ...s.settings, ...p } })),
    updateProfile: p => setState(s => ({ ...s, profile: { ...s.profile, ...p } })),
    reset: () => { storage.remove('state'); setState(seed); },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
