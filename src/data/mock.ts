import type { AppState, Friend, Message, Story } from '../types';
const ago = (min: number) => Date.now() - min * 60000;
const F = (id: string, name: string, username: string, emoji: string, color: string, streak = 0, newSnap = false, unread = 0): Friend =>
  ({ id, name, username, emoji, color, streak, newSnap, unread });

const friends: Friend[] = [
  F('lena', 'Lena Hoffmann', 'lena.h', '🦊', '#FFB36B', 124, true),
  F('max', 'Max Weber', 'maxweber', '🎧', '#7CC7FF', 58, false, 2),
  F('sophie', 'Sophie Klein', 'sophie.k', '🌸', '#FF9EC4', 203),
  F('jonas', 'Jonas Richter', 'jonas_r', '🏔️', '#9FE0A8', 12),
  F('mia', 'Mia Schneider', 'miaschn', '🎨', '#C3A6FF', 31, true),
  F('tom', 'Tom Fischer', 'tomfischer', '⚽', '#FFD86B', 7),
  F('clara', 'Clara Wolf', 'clara.w', '📚', '#8FE3D3', 89, false, 1),
];
const suggestions: Friend[] = [
  F('anna', 'Anna Becker', 'anna.b', '🐼', '#FFC1A1'), F('felix', 'Felix Braun', 'felixb', '🎸', '#A1D6FF'),
  F('nora', 'Nora Lange', 'nora_l', '🌻', '#FFE58A'), F('paul', 'Paul Vogel', 'paulvogel', '🚲', '#B5F0B0'),
];
const t = (id: string, friendId: string, from: 'me' | 'them', min: number, text: string): Message => ({ id, friendId, from, ts: ago(min), text });
const messages: Message[] = [
  t('m1', 'max', 'me', 95, 'Gehst du heute zum Konzert?'),
  t('m2', 'max', 'them', 12, 'Klar! Treffen wir uns um 19 Uhr?'),
  t('m3', 'max', 'them', 11, 'Ich bring die Tickets mit 🎟️'),
  t('m4', 'sophie', 'them', 300, 'Danke für gestern, war richtig schön ☀️'),
  t('m5', 'sophie', 'me', 280, 'Immer wieder gern!'),
  t('m6', 'jonas', 'me', 1500, 'Wie war die Wanderung?'),
  t('m7', 'jonas', 'them', 1440, 'Mega, Foto kommt später 🏔️'),
  t('m8', 'clara', 'them', 40, 'Hast du das Buch schon durch?'),
  t('m9', 'tom', 'me', 2600, 'Samstag Training?'),
  { id: 's1', friendId: 'lena', from: 'them', ts: ago(6), ephemeral: true, opened: false, snap: { bg: 'linear-gradient(160deg,#ffb88c,#de6262)', emoji: '🌅', caption: 'Guten Morgen!' } },
  { id: 's2', friendId: 'mia', from: 'them', ts: ago(25), ephemeral: true, opened: false, snap: { bg: 'linear-gradient(160deg,#a18cd1,#fbc2eb)', emoji: '🎨', caption: 'Neues Bild fertig' } },
];
const item = (id: string, bg: string, emoji: string, caption: string, min: number) => ({ id, bg, emoji, caption, ts: ago(min) });
const stories: Story[] = [
  { authorId: 'lena', seen: false, items: [item('l1', 'linear-gradient(160deg,#f6d365,#fda085)', '🌴', 'Urlaubsmodus', 55), item('l2', 'linear-gradient(160deg,#fa709a,#fee140)', '🍹', 'Sonnenuntergang', 40)] },
  { authorId: 'max', seen: false, items: [item('x1', 'linear-gradient(160deg,#30cfd0,#330867)', '🎧', 'Soundcheck', 120), item('x2', 'linear-gradient(160deg,#667eea,#764ba2)', '🎸', 'Heute Abend live', 100)] },
  { authorId: 'sophie', seen: false, items: [item('s1', 'linear-gradient(160deg,#ffecd2,#fcb69f)', '☕', 'Kaffeepause', 200)] },
  { authorId: 'jonas', seen: true, items: [item('j1', 'linear-gradient(160deg,#84fab0,#8fd3f4)', '🏔️', 'Gipfel erreicht!', 500), item('j2', 'linear-gradient(160deg,#a8edea,#fed6e3)', '🥾', 'Rückweg', 480)] },
  { authorId: 'clara', seen: false, items: [item('c1', 'linear-gradient(160deg,#d4fc79,#96e6a1)', '📚', 'Lernsession', 300)] },
  { authorId: 'tom', seen: true, items: [item('t1', 'linear-gradient(160deg,#43e97b,#38f9d7)', '⚽', 'Sieg im Derby', 800)] },
];
export const seed: AppState = {
  profile: { name: 'Dein Name', username: 'flitz.user', score: 1280 },
  settings: { sound: true, notifications: true },
  friends, suggestions, messages, stories, lastSnap: null, blocked: [],
};
