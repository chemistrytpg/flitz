import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { beep } from './lib/sound';
import { cloud, toMessage, type MsgRow } from './services/cloud';
import { storage } from './services/storage';
import { sb } from './services/supabase';
import type { AppState, Friend, Me, Message, Profile, Settings, SnapContent, StoryItem, AvatarConfig, MediaInfo } from './types';
import { squareThumb } from './lib/image';

interface Store extends AppState {
  typing: Record<string, boolean>; notice: string | null; cloud: boolean; me: Me;
  setActiveChat(id: string | null): void;
  sendText(friendId: string, text: string): void;
  sendMedia(chatId: string, file: File): Promise<string | null>;
  deleteMessage(id: string, scope: 'all' | 'me'): Promise<string | null>;
  saveMemory(image: string): Promise<string | null>;
  createGroup(name: string, memberIds: string[]): Promise<string | null>;
  leaveGroup(id: string): Promise<string | null>;
  addGroupMembers(id: string, memberIds: string[]): Promise<string | null>;
  removeGroupMember(id: string, userId: string): Promise<string | null>;
  sendSnap(friendIds: string[], image: string, opts: { ephemeral: boolean; toStory: boolean }): void;
  openSnap(messageId: string): void;
  markRead(friendId: string): void;
  markStorySeen(authorId: string): void;
  setLastSnap(image: string): void;
  updateSettings(p: Partial<Settings>): void;
  updateProfile(p: Partial<Profile>): void;
  updateAvatar(file: File): Promise<string | null>;
  updateEmoji(emoji: string): Promise<string | null>;
  reset(): void;
  searchUsers(q: string): Promise<Friend[]>;
  pendingRequests: number;
  reload(): Promise<void>;
  addCloudFriend(f: Friend): Promise<string | null>;
  blockUser(id: string): Promise<void>;
  reportUser(friendId: string, reason: string, details: string, msg?: Message, discoverId?: string): Promise<string | null>;
  updateAvatarConfig(cfg: AvatarConfig): Promise<string | null>;
  removeAvatarPhoto(): Promise<string | null>;
  postDiscover(image: string): Promise<string | null>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const c = useContext(Ctx); if (!c) throw new Error('StoreProvider fehlt'); return c; };
const uid = () => Math.random().toString(36).slice(2, 10);

export function StoreProvider({ me, children }: { me: Me; children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({
    profile: { name: me.displayName, username: me.username, score: me.score, emoji: me.emoji, avatarUrl: me.avatarUrl ?? null, avatarConfig: me.avatarConfig ?? null },
    settings: storage.get('settings', { sound: true, notifications: true }),
    friends: [], groups: [], suggestions: [], messages: [], stories: [], lastSnap: null, blocked: [],
  }));
  const [typing] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const ref = useRef(state); ref.current = state;
  const active = useRef<string | null>(null);
  const flash = (t: string) => { setNotice(t); window.setTimeout(() => setNotice(null), 3200); };
  const countPending = () => sb.from('friend_requests').select('id', { count: 'exact', head: true }).eq('receiver_id', me.id).eq('status', 'pending').then(r => setPending(r.count ?? 0));
  const reload = async () => { const d = await cloud.load(me.id); setState(s => ({ ...s, ...d })); await countPending(); };

  useEffect(() => { storage.set('settings', state.settings); }, [state.settings]);

  useEffect(() => {
    const load = () => cloud.load(me.id).then(d => setState(s => ({ ...s, ...d })));
    load().catch(() => flash('Daten konnten nicht geladen werden.'));
    countPending();
    const ch = sb.channel(`inbox-${me.id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
      const row = payload.new as MsgRow;
      if (row.sender_id === me.id) return;
      const m = toMessage(row, me.id);
      const grp = ref.current.groups.find(g => g.id === m.friendId);
      const from = grp ?? ref.current.friends.find(f => f.id === m.friendId);
      if (!from) { load(); return; }
      const open = active.current === m.friendId;
      setState(s => ({ ...s, messages: [...s.messages, m],
        groups: grp && !open ? s.groups.map(g => g.id === grp.id ? { ...g, unread: (g.unread ?? 0) + 1 } : g) : s.groups,
        friends: grp ? s.friends : s.friends.map(f => f.id === m.friendId ? { ...f, unread: !open && m.text ? f.unread + 1 : f.unread, newSnap: !open && !!m.snap ? true : f.newSnap } : f) }));
      if (ref.current.settings.sound) beep();
      if (!open && ref.current.settings.notifications) flash(`${from.name}: ${m.text ?? (m.media ? `📎 ${m.media.name}` : 'Neuer Snap')}`);
    })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, p => { const id = (p.old as { id?: string }).id; if (id) setState(s => ({ ...s, messages: s.messages.filter(m => m.id !== id) })); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'friend_requests', filter: `receiver_id=eq.${me.id}` }, () => { countPending(); flash('Neue Freundschaftsanfrage'); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'friend_requests', filter: `sender_id=eq.${me.id}` }, p => { if ((p.new as { status?: string }).status === 'accepted') { load(); flash('Deine Freundschaftsanfrage wurde angenommen'); } })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_group_members', filter: `user_id=eq.${me.id}` }, () => { load(); flash('Du wurdest zu einer Gruppe hinzugefügt'); })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [me.id]);


  const pushCloud = (chatId: string, p: { text?: string; image?: string; ephemeral?: boolean; media?: MediaInfo }) => {
    const tmp = uid();
    const group = ref.current.groups.some(g => g.id === chatId);
    const local: Message = { id: tmp, friendId: chatId, from: 'me', senderId: me.id, ts: Date.now(), text: p.text, media: p.media, snap: p.image ? { image: p.image, bg: '#111' } : undefined, ephemeral: p.ephemeral, opened: false };
    setState(s => ({ ...s, messages: [...s.messages, local] }));
    cloud.send(me.id, chatId, p, group).then(r => {
      if (typeof r === 'string') { setState(s => ({ ...s, messages: s.messages.filter(m => m.id !== tmp) })); flash(r); }
      else setState(s => ({ ...s, messages: s.messages.map(m => (m.id === tmp ? { ...m, id: r.id } : m)) }));
    });
  };

  const store: Store = {
    ...state, typing, notice, cloud: true, me,
    setActiveChat: id => { active.current = id; },
    sendText: (friendId, text) => pushCloud(friendId, { text }),
    deleteMessage: async (id, scope) => {
      const m = ref.current.messages.find(x => x.id === id); if (!m) return null;
      setState(s => ({ ...s, messages: s.messages.filter(x => x.id !== id) }));
      const e = scope === 'all' ? await cloud.deleteMessage(id, m.media?.path) : await cloud.hideMessage(me.id, id);
      if (e) { setState(s => ({ ...s, messages: [...s.messages, m] })); return 'Löschen nicht möglich. Wurde die Datenbank-Migration ausgeführt?'; }
      return null;
    },
    saveMemory: image => cloud.saveMemory(me.id, image),
    sendMedia: async (chatId, file) => {
      const up = await cloud.uploadMedia(me.id, file);
      if (typeof up === 'string') return up;
      pushCloud(chatId, { media: up }); return null;
    },
    createGroup: async (name, ids) => { const e = await cloud.createGroup(name, ids); if (!e) await reload(); return e; },
    addGroupMembers: async (id, ids) => { const e = await cloud.addGroupMembers(id, ids); if (!e) await reload(); return e; },
    removeGroupMember: async (id, userId) => { const e = await cloud.removeGroupMember(id, userId); if (!e) await reload(); return e; },
    leaveGroup: async id => {
      const e = await cloud.leaveGroup(id);
      if (!e) setState(s => ({ ...s, groups: s.groups.filter(g => g.id !== id), messages: s.messages.filter(m => m.friendId !== id) }));
      return e;
    },
    sendSnap: (ids, image, opts) => {
      const snap: SnapContent = { image, bg: '#111' };
      if (opts.toStory) {
        const it: StoryItem = { ...snap, id: uid(), ts: Date.now() };
        setState(s => ({ ...s, lastSnap: image, stories: s.stories.some(x => x.authorId === 'me')
          ? s.stories.map(x => x.authorId === 'me' ? { ...x, items: [...x.items, it], seen: false } : x)
          : [{ authorId: 'me', items: [it], seen: false }, ...s.stories] }));
        cloud.addStory(me.id, image).then(e => e && flash('Story konnte nicht gespeichert werden.'));
      } else setState(s => ({ ...s, lastSnap: image }));
      ids.forEach(id => pushCloud(id, { image, ephemeral: opts.ephemeral }));
      const points = ids.length * 3 + (opts.toStory ? 5 : 0);
      setState(s => ({ ...s, profile: { ...s.profile, score: s.profile.score + points } }));
      cloud.bumpScore(points);
    },
    openSnap: id => { setState(s => ({ ...s, messages: s.messages.map(m => (m.id === id ? { ...m, opened: true } : m)) })); cloud.openMessage(id); },
    markRead: id => {
      if (ref.current.groups.some(g => g.id === id)) { setState(s => ({ ...s, groups: s.groups.map(g => (g.id === id ? { ...g, unread: 0 } : g)) })); return; }
      setState(s => ({ ...s, friends: s.friends.map(f => (f.id === id ? { ...f, unread: 0, newSnap: false } : f)) })); cloud.markRead(id);
    },
    markStorySeen: id => setState(s => ({ ...s, stories: s.stories.map(x => (x.authorId === id ? { ...x, seen: true } : x)) })),
    setLastSnap: image => setState(s => ({ ...s, lastSnap: image })),
    updateSettings: p => setState(s => ({ ...s, settings: { ...s.settings, ...p } })),
    updateProfile: p => setState(s => ({ ...s, profile: { ...s.profile, ...p } })),
    updateAvatar: async file => {
      if (!file.type.startsWith('image/')) return 'Bitte eine Bilddatei auswählen.';
      if (file.size > 5 * 1024 * 1024) return 'Das Bild darf höchstens 5 MB groß sein.';
      let blob: Blob;
      try { blob = await squareThumb(file, 512); } catch { return 'Das Bild konnte nicht gelesen werden.'; }
      const path = `${me.id}/avatar-${Date.now()}.jpg`;
      const { error: uploadError } = await sb.storage.from('avatar-images').upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
      if (uploadError) return uploadError.message;
      const { data } = sb.storage.from('avatar-images').getPublicUrl(path);
      const { error: updateError } = await sb.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', me.id);
      if (updateError) return updateError.message;
      setState(s => ({ ...s, profile: { ...s.profile, avatarUrl: data.publicUrl } }));
      return null;
    },
    updateEmoji: async emoji => {
      const { error } = await sb.from('profiles').update({ emoji }).eq('id', me.id);
      if (error) return error.message;
      setState(s => ({ ...s, profile: { ...s.profile, emoji } }));
      return null;
    },
    reset: () => { storage.remove('state'); setState(s => ({ ...s, friends: [], suggestions: [], messages: [], stories: [], blocked: [], groups: [], lastSnap: null })); },
    pendingRequests: pending,
    reload,
    updateAvatarConfig: async cfg => {
      const { error } = await sb.from('profiles').update({ avatar_config: cfg }).eq('id', me.id);
      if (error) return error.message;
      setState(s => ({ ...s, profile: { ...s.profile, avatarConfig: cfg } })); return null;
    },
    removeAvatarPhoto: async () => {
      const { error } = await sb.from('profiles').update({ avatar_url: null }).eq('id', me.id);
      if (error) return error.message;
      setState(s => ({ ...s, profile: { ...s.profile, avatarUrl: null } })); return null;
    },
    postDiscover: image => cloud.discoverPost(me.id, image),
    searchUsers: q => cloud.search(q, me.id),
    addCloudFriend: async f => cloud.addFriend(f.id),
    blockUser: async id => {
      await cloud.block(id);
      setState(s => ({ ...s, blocked: [...s.blocked, id], friends: s.friends.filter(f => f.id !== id), messages: s.messages.filter(m => m.friendId !== id) }));
      flash('Nutzer blockiert.');
    },
    reportUser: async (friendId, reason, details, m, discoverId) => {
      return cloud.report(me.id, friendId, reason, details, m, discoverId);
    },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
