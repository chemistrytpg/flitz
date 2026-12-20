import { fitBlob } from '../lib/image';
import type { AvatarConfig, ChatGroup, DiscoverPost, Friend, MediaInfo, Message, Story } from '../types';
import { sb } from './supabase';

export interface MsgRow { id: string; sender_id: string; recipient_id: string | null; group_id?: string | null; media_path?: string | null; media_type?: MediaInfo['type'] | null; media_name?: string | null; media_size?: number | null; text: string | null; image: string | null; ephemeral: boolean; opened: boolean; read_at: string | null; created_at: string }
export interface P { id: string; username: string; display_name: string | null; emoji: string; avatar_url?: string | null; avatar_config?: AvatarConfig | null }
export interface AdminUser { id: string; username: string; display_name: string | null; emoji: string; avatar_url: string | null; avatar_config: AvatarConfig | null; role: string; banned: boolean; banned_until: string | null; warnings: number; created_at: string }
export interface ModLog { created_at: string; action: string; reason: string | null; admin_name: string | null; target_name: string | null; ban_until: string | null }
export interface MemoryItem { id: string; path: string; ts: number; url: string }
export interface ReportRow {
  id: string; reason: string; details: string | null; snapshot_text: string | null; snapshot_image: string | null; message_id: string | null; discover_id: string | null; snapshot_media: string | null; reported_id: string;
  created_at: string; reporter: { username: string } | null; reported: { username: string; banned: boolean } | null;
}
const COLORS = ['#FFB36B', '#7CC7FF', '#FF9EC4', '#9FE0A8', '#C3A6FF', '#FFD86B', '#8FE3D3', '#FFC1A1'];
const colorOf = (id: string) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
export const toFriend = (p: P): Friend => ({ id: p.id, name: p.display_name || p.username, username: p.username, emoji: p.emoji, avatarUrl: p.avatar_url ?? null, avatarConfig: p.avatar_config ?? null, color: colorOf(p.id), streak: 0, newSnap: false, unread: 0 });
const UUID = /^[0-9a-f-]{36}$/i;

export const toMessage = (r: MsgRow, me: string): Message => ({
  id: r.id, friendId: r.group_id ?? (r.sender_id === me ? r.recipient_id! : r.sender_id), from: r.sender_id === me ? 'me' : 'them', senderId: r.sender_id,
  ts: Date.parse(r.created_at), text: r.text ?? undefined, snap: r.image ? { image: r.image, bg: '#111' } : undefined,
  media: r.media_path ? { path: r.media_path, type: r.media_type ?? 'file', name: r.media_name ?? 'Datei', size: r.media_size ?? 0 } : undefined,
  ephemeral: r.ephemeral, opened: r.opened,
});
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'application/pdf', 'text/plain'];
const msg = (e: { message: string } | null) => (e ? e.message : null);

export const cloud = {
  async load(me: string) {
    const [fr, bl, ms, st, gr, hd] = await Promise.all([
      sb.from('friendships').select('friend:profiles!friend_id(id,username,display_name,emoji,avatar_url,avatar_config)').eq('user_id', me),
      sb.from('blocks').select('blocked_id').eq('blocker_id', me),
      sb.from('messages').select('*').order('created_at', { ascending: false }).limit(300),
      sb.from('stories').select('*').gte('created_at', new Date(Date.now() - 864e5).toISOString()).order('created_at', { ascending: true }),
      sb.from('chat_groups').select('id,name,created_by,members:chat_group_members(user_id,role,profile:profiles!user_id(id,username,display_name,emoji,avatar_url,avatar_config))'),
      sb.from('message_hides').select('message_id').eq('user_id', me),
    ]);
    if (fr.error) throw fr.error;
    const hidden = new Set(((hd.data ?? []) as { message_id: string }[]).map(x => x.message_id));
    const rows = ((ms.data ?? []) as MsgRow[]).reverse().filter(r => !hidden.has(r.id));
    const messages = rows.map(r => toMessage(r, me));
    const friends = ((fr.data ?? []) as unknown as { friend: P }[]).map(x => {
      const f = toFriend(x.friend);
      const incoming = rows.filter(r => r.sender_id === f.id && r.recipient_id === me);
      return { ...f, unread: incoming.filter(r => r.text && !r.read_at).length, newSnap: incoming.some(r => r.image && r.ephemeral && !r.opened) };
    });
    type GR = { id: string; name: string; created_by: string; members: { user_id: string; profile: P | null }[] };
    const groups: ChatGroup[] = ((gr.data ?? []) as unknown as GR[]).map(g => ({ id: g.id, name: g.name, ownerId: g.created_by, members: g.members.filter(m => m.profile).map(m => toFriend(m.profile!)), unread: 0 }));
    const by = new Map<string, Story>();
    for (const r of (st.data ?? []) as { id: string; user_id: string; image: string; created_at: string }[]) {
      const id = r.user_id === me ? 'me' : r.user_id;
      if (id !== 'me' && !friends.some(f => f.id === id)) continue;
      const s = by.get(id) ?? { authorId: id, seen: false, items: [] };
      s.items.push({ id: r.id, image: r.image, bg: '#111', ts: Date.parse(r.created_at) });
      by.set(id, s);
    }
    return { friends, groups, messages, stories: [...by.values()], blocked: ((bl.data ?? []) as { blocked_id: string }[]).map(b => b.blocked_id) };
  },
  async send(me: string, to: string, p: { text?: string; image?: string; ephemeral?: boolean; media?: MediaInfo }, group = false): Promise<Message | string> {
    const row: Record<string, unknown> = { sender_id: me, text: p.text ?? null, image: p.image ?? null, ephemeral: !!p.ephemeral };
    if (group) row.group_id = to; else row.recipient_id = to;
    if (p.media) Object.assign(row, { media_path: p.media.path, media_type: p.media.type, media_name: p.media.name, media_size: p.media.size });
    const { data, error } = await sb.from('messages').insert(row).select().single();
    return error ? 'Senden nicht möglich. Seid ihr noch befreundet bzw. in der Gruppe?' : toMessage(data as MsgRow, me);
  },
  async uploadMedia(me: string, file: File): Promise<MediaInfo | string> {
    if (file.size > 10 * 1024 * 1024) return 'Die Datei darf höchstens 10 MB groß sein.';
    const t = file.type;
    const type: MediaInfo['type'] = t.startsWith('image/') ? 'image' : t.startsWith('video/') ? 'video' : t.startsWith('audio/') ? 'audio' : 'file';
    if (!ALLOWED.includes(t)) return 'Dieser Dateityp wird nicht unterstützt (erlaubt: Bilder, Videos, Audio, PDF, Text).';
    let body: Blob = file;
    if (type === 'image' && t !== 'image/gif') { try { body = await fitBlob(file, 1600); } catch { return 'Das Bild konnte nicht gelesen werden.'; } }
    const ext = body === file ? (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : 'jpg';
    const path = `${me}/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from('chat-media').upload(path, body, { contentType: body === file ? t : 'image/jpeg', cacheControl: '3600' });
    if (error) return error.message;
    return { path, type, name: file.name.slice(0, 120), size: body.size };
  },
  async deleteMessage(id: string, mediaPath?: string) {
    const { error } = await sb.from('messages').delete().eq('id', id);
    if (!error && mediaPath) void sb.storage.from('chat-media').remove([mediaPath]);
    return msg(error);
  },
  async hideMessage(me: string, id: string) { return msg((await sb.from('message_hides').insert({ user_id: me, message_id: id })).error); },
  async saveMemory(me: string, image: string): Promise<string | null> {
    let blob: Blob;
    try { blob = await (await fetch(image)).blob(); } catch { return 'Das Bild konnte nicht gelesen werden.'; }
    if (blob.size > 5 * 1024 * 1024) return 'Das Bild ist zu groß (max. 5 MB).';
    const path = `${me}/${crypto.randomUUID()}.jpg`;
    const up = await sb.storage.from('memories').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '3600' });
    if (up.error) return up.error.message;
    const { error } = await sb.from('memories').insert({ user_id: me, path });
    if (error) { void sb.storage.from('memories').remove([path]); return error.message; }
    return null;
  },
  async listMemories(): Promise<MemoryItem[]> {
    const { data, error } = await sb.from('memories').select('id,path,created_at').order('created_at', { ascending: false }).limit(120);
    if (error) throw error;
    const rows = (data ?? []) as { id: string; path: string; created_at: string }[];
    if (rows.length === 0) return [];
    const { data: urls } = await sb.storage.from('memories').createSignedUrls(rows.map(r => r.path), 3600);
    return rows.map((r, i) => ({ id: r.id, path: r.path, ts: Date.parse(r.created_at), url: urls?.[i]?.signedUrl ?? '' })).filter(r => r.url);
  },
  async deleteMemory(id: string, path: string) {
    const { error } = await sb.from('memories').delete().eq('id', id);
    if (!error) void sb.storage.from('memories').remove([path]);
    return msg(error);
  },
  async signedUrl(path: string): Promise<string | null> { const { data } = await sb.storage.from('chat-media').createSignedUrl(path, 3600); return data?.signedUrl ?? null; },
  async createGroup(name: string, ids: string[]) { return msg((await sb.rpc('create_group', { group_name: name, member_ids: ids })).error); },
  async leaveGroup(gid: string) { return msg((await sb.rpc('leave_group', { gid })).error); },
  async addGroupMembers(gid: string, ids: string[]) { return msg((await sb.rpc('add_group_members', { gid, member_ids: ids })).error); },
  async removeGroupMember(gid: string, uid: string) { return msg((await sb.rpc('remove_group_member', { gid, uid })).error); },
  async addStory(me: string, image: string) { return msg((await sb.from('stories').insert({ user_id: me, image })).error); },
  async markRead(fid: string) { await sb.rpc('mark_read', { fid }); },
  async openMessage(mid: string) { if (UUID.test(mid)) await sb.rpc('open_message', { mid }); },
  async bumpScore(n: number) { await sb.rpc('bump_score', { n }); },
  async search(q: string, me: string): Promise<Friend[]> {
    const { data } = await sb.from('profiles').select('id,username,display_name,emoji,avatar_url,avatar_config').ilike('username', `${q.toLowerCase().replace(/[%_]/g, '')}%`).eq('banned', false).neq('id', me).limit(8);
    return ((data ?? []) as P[]).map(toFriend);
  },
  async addFriend(fid: string) { return msg((await sb.rpc('send_friend_request', { target_id: fid })).error); },
  async block(uid: string) { await sb.rpc('block_user', { uid }); },
  async report(me: string, reportedId: string, reason: string, details: string, m?: Message, discoverId?: string) {
    const { error } = await sb.from('reports').insert({
      reporter_id: me, reported_id: reportedId, message_id: m && UUID.test(m.id) ? m.id : null, discover_id: discoverId ?? null, reason, details: details || null,
      snapshot_text: m?.text ?? (m?.media ? `[${m.media.type}] ${m.media.name}` : null), snapshot_media: m?.media?.path ?? null, snapshot_image: m?.snap?.image ?? null,
    });
    return msg(error);
  },
  async discoverList(me: string): Promise<DiscoverPost[]> {
    const [p, l] = await Promise.all([
      sb.from('discover_posts').select('id,user_id,image_url,caption,created_at,author:profiles!user_id(id,username,display_name,emoji,avatar_url,avatar_config),likes:discover_likes(count)').order('created_at', { ascending: false }).limit(40),
      sb.from('discover_likes').select('post_id').eq('user_id', me),
    ]);
    if (p.error) throw p.error;
    const mine = new Set(((l.data ?? []) as { post_id: string }[]).map(x => x.post_id));
    type R = { id: string; user_id: string; image_url: string; caption: string | null; created_at: string; author: P | null; likes: { count: number }[] };
    return ((p.data ?? []) as unknown as R[]).filter(r => r.author).map(r => ({ id: r.id, authorId: r.user_id, author: toFriend(r.author!), image: r.image_url, caption: r.caption ?? undefined, ts: Date.parse(r.created_at), likes: r.likes?.[0]?.count ?? 0, liked: mine.has(r.id) }));
  },
  async discoverLike(me: string, id: string, like: boolean) {
    return msg(like ? (await sb.from('discover_likes').insert({ post_id: id, user_id: me })).error : (await sb.from('discover_likes').delete().eq('post_id', id).eq('user_id', me)).error);
  },
  async discoverDelete(id: string, url: string) {
    const { error } = await sb.from('discover_posts').delete().eq('id', id);
    if (!error) { const key = url.split('/discover/')[1]; if (key) await sb.storage.from('discover').remove([key]); }
    return msg(error);
  },
  async discoverPost(me: string, image: string): Promise<string | null> {
    const blob = await (await fetch(image)).blob();
    const path = `${me}/${Date.now()}.jpg`;
    const up = await sb.storage.from('discover').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '3600' });
    if (up.error) return up.error.message;
    const url = sb.storage.from('discover').getPublicUrl(path).data.publicUrl;
    return msg((await sb.from('discover_posts').insert({ user_id: me, image_url: url })).error);
  },
  async listReports(): Promise<ReportRow[]> {
    const { data, error } = await sb.from('reports').select('*, reporter:profiles!reporter_id(username), reported:profiles!reported_id(username,banned)').eq('status', 'open').order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []) as unknown as ReportRow[];
  },
  async adminResolve(rid: string, act: 'dismiss' | 'none' | 'warn' | 'ban', note: string | null, days: number | null, del: boolean) { return msg((await sb.rpc('admin_resolve_report', { rid, act, note, days, del })).error); },
  async adminSearch(q: string, onlyBanned: boolean): Promise<AdminUser[]> { const { data, error } = await sb.rpc('admin_search_users', { q, only_banned: onlyBanned, lim: 20 }); if (error) throw error; return (data ?? []) as AdminUser[]; },
  async adminWarn(uid: string, reason: string) { return msg((await sb.rpc('admin_warn_user', { uid, reason })).error); },
  async adminBan(uid: string, reason: string, days: number | null) { return msg((await sb.rpc('admin_ban_user', { uid, reason, days })).error); },
  async adminUnban(uid: string) { return msg((await sb.rpc('admin_unban_user', { uid })).error); },
  async adminClearWarnings(uid: string) { return msg((await sb.rpc('admin_clear_warnings', { uid })).error); },
  async adminLog(): Promise<ModLog[]> { const { data, error } = await sb.rpc('admin_recent_actions', { lim: 50 }); if (error) throw error; return (data ?? []) as ModLog[]; },
  async myBanInfo(): Promise<{ reason: string | null; ban_until: string | null } | null> { const { data } = await sb.rpc('my_ban_info'); return ((data ?? []) as { reason: string | null; ban_until: string | null }[])[0] ?? null; },
  async pendingWarnings(): Promise<{ id: string; reason: string; created_at: string }[]> { const { data } = await sb.from('user_warnings').select('id,reason,created_at').eq('acknowledged', false).order('created_at'); return (data ?? []) as { id: string; reason: string; created_at: string }[]; },
  async ackWarnings() { await sb.rpc('ack_warnings'); },
};
