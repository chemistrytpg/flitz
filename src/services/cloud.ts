
import type { Friend, Message, Story } from '../types';
import { sb } from './supabase';

export interface MsgRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  text: string | null;
  image: string | null;
  ephemeral: boolean;
  opened: boolean;
  read_at: string | null;
  created_at: string;
}

interface P {
  id: string;
  username: string;
  display_name: string | null;
  emoji: string;
}

export interface ReportRow {
  id: string;
  reason: string;
  details: string | null;
  snapshot_text: string | null;
  snapshot_image: string | null;
  message_id: string | null;
  created_at: string;
  reporter: { username: string } | null;
  reported: { username: string; banned: boolean } | null;
}

const COLORS = [
  '#FFB36B', '#7CC7FF', '#FF9EC4', '#9FE0A8',
  '#C3A6FF', '#FFD86B', '#8FE3D3', '#FFC1A1',
];

const colorOf = (id: string) =>
  COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

const toFriend = (p: P): Friend => ({
  id: p.id,
  name: p.display_name || p.username,
  username: p.username,
  emoji: p.emoji,
  color: colorOf(p.id),
  streak: 0,
  newSnap: false,
  unread: 0,
});

const UUID = /^[0-9a-f-]{36}$/i;

export const toMessage = (r: MsgRow, me: string): Message => ({
  id: r.id,
  friendId: r.sender_id === me ? r.recipient_id : r.sender_id,
  from: r.sender_id === me ? 'me' : 'them',
  ts: Date.parse(r.created_at),
  text: r.text ?? undefined,
  snap: r.image ? { image: r.image, bg: '#111' } : undefined,
  ephemeral: r.ephemeral,
  opened: r.opened,
});

const msg = (e: { message: string } | null) => (e ? e.message : null);

export const cloud = {
  async load(me: string) {
    const [fr, bl, ms, st] = await Promise.all([
      sb.from('friendships')
        .select('friend:profiles!friend_id(id,username,display_name,emoji)')
        .eq('user_id', me),

      sb.from('blocks')
        .select('blocked_id')
        .eq('blocker_id', me),

      sb.from('messages')
        .select('*')
        .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
        .order('created_at', { ascending: false })
        .limit(300),

      sb.from('stories')
        .select('*')
        .gte('created_at', new Date(Date.now() - 864e5).toISOString())
        .order('created_at', { ascending: true }),
    ]);

    if (fr.error) throw fr.error;

    const rows = ((ms.data ?? []) as MsgRow[]).reverse();
    const messages = rows.map(r => toMessage(r, me));

    const friends = ((fr.data ?? []) as unknown as { friend: P }[]).map(x => {
      const f = toFriend(x.friend);
      const incoming = rows.filter(
        r => r.sender_id === f.id && r.recipient_id === me
      );

      return {
        ...f,
        unread: incoming.filter(r => r.text && !r.read_at).length,
        newSnap: incoming.some(r => r.image && r.ephemeral && !r.opened),
      };
    });

    const by = new Map<string, Story>();

    for (const r of (st.data ?? []) as {
      id: string;
      user_id: string;
      image: string;
      created_at: string;
    }[]) {
      const id = r.user_id === me ? 'me' : r.user_id;

      if (id !== 'me' && !friends.some(f => f.id === id)) continue;

      const s = by.get(id) ?? {
        authorId: id,
        seen: false,
        items: [],
      };

      s.items.push({
        id: r.id,
        image: r.image,
        bg: '#111',
        ts: Date.parse(r.created_at),
      });

      by.set(id, s);
    }

    return {
      friends,
      messages,
      stories: [...by.values()],
      blocked: ((bl.data ?? []) as { blocked_id: string }[]).map(
        b => b.blocked_id
      ),
    };
  },

  async send(
    me: string,
    to: string,
    p: { text?: string; image?: string; ephemeral?: boolean }
  ): Promise<Message | string> {
    const { data, error } = await sb
      .from('messages')
      .insert({
        sender_id: me,
        recipient_id: to,
        text: p.text ?? null,
        image: p.image ?? null,
        ephemeral: !!p.ephemeral,
      })
      .select()
      .single();

    return error
      ? 'Senden nicht möglich. Seid ihr noch befreundet?'
      : toMessage(data as MsgRow, me);
  },

  async addStory(me: string, image: string) {
    return msg((await sb.from('stories').insert({
      user_id: me,
      image,
    })).error);
  },

  async markRead(fid: string) {
    await sb.rpc('mark_read', { fid });
  },

  async openMessage(mid: string) {
    if (UUID.test(mid)) await sb.rpc('open_message', { mid });
  },

  async bumpScore(n: number) {
    await sb.rpc('bump_score', { n });
  },

  async search(q: string, me: string): Promise<Friend[]> {
    const { data } = await sb
      .from('profiles')
      .select('id,username,display_name,emoji')
      .ilike('username', `${q.toLowerCase().replace(/[%_]/g, '')}%`)
      .eq('banned', false)
      .neq('id', me)
      .limit(8);

    return ((data ?? []) as P[]).map(toFriend);
  },

  async addFriend(fid: string) {
    return msg((await sb.rpc('send_friend_request', {
      target_id: fid,
    })).error);
  },

  async block(uid: string) {
    await sb.rpc('block_user', { uid });
  },

  async report(
    me: string,
    reportedId: string,
    reason: string,
    details: string,
    m?: Message
  ) {
    const { error } = await sb.from('reports').insert({
      reporter_id: me,
      reported_id: reportedId,
      message_id: m && UUID.test(m.id) ? m.id : null,
      reason,
      details: details || null,
      snapshot_text: m?.text ?? null,
      snapshot_image: m?.snap?.image ?? null,
    });

    return msg(error);
  },

  async listReports(): Promise<ReportRow[]> {
    const { data, error } = await sb
      .from('reports')
      .select('*, reporter:profiles!reporter_id(username), reported:profiles!reported_id(username,banned)')
      .eq('status', 'open')
      .order('created_at', { ascending: true });

    if (error) throw error;

    return (data ?? []) as unknown as ReportRow[];
  },

  async resolve(rid: string, act: 'dismiss' | 'ban' | 'delete_message') {
    return msg((await sb.rpc('admin_resolve_report', {
      rid,
      act,
    })).error);
  },
};
