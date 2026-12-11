
import { useEffect, useState } from 'react';
import {
  Flame,
  MessageSquare,
  Search,
  Send,
  Square,
  UserPlus,
} from 'lucide-react';

import { ago } from '../lib/time';
import { useStore } from '../store';
import type { Friend } from '../types';
import Avatar from './Avatar';

export default function ChatList({
  onOpen,
}: {
  onOpen: (id: string) => void;
}) {
  const {
    friends,
    messages,
    cloud,
    searchUsers,
    addCloudFriend,
  } = useStore();

  const [q, setQ] = useState('');
  const [found, setFound] = useState<Friend[]>([]);
  const [feedback, setFeedback] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    if (!cloud || q.trim().length < 2) {
      setFound([]);
      return;
    }

    const t = setTimeout(() => {
      searchUsers(q.trim()).then(r => {
        setFound(
          r.filter(u => !friends.some(f => f.id === u.id))
        );
      });
    }, 300);

    return () => clearTimeout(t);
  }, [q, cloud, friends.length, searchUsers]);

  const last = (id: string) =>
    messages
      .filter(m => m.friendId === id)
      .sort((a, b) => b.ts - a.ts)[0];

  const list = friends
    .filter(f =>
      (f.name + f.username)
        .toLowerCase()
        .includes(q.toLowerCase())
    )
    .sort(
      (a, b) =>
        (last(b.id)?.ts ?? 0) -
        (last(a.id)?.ts ?? 0)
    );

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-white">
      <div className="px-4 pb-2 pt-1">
        <div className="flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-2.5">
          <Search className="h-4 w-4 text-neutral-400" />

          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Freunde suchen"
            aria-label="Freunde suchen"
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className={`px-4 pb-2 text-xs ${
            feedback.error
              ? 'text-accent-red'
              : 'text-emerald-600'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {cloud && found.length > 0 && (
        <section className="py-2">
          <h2 className="px-4 pb-1 text-sm font-extrabold text-neutral-500">
            Nutzer finden
          </h2>

          {found.map(u => (
            <div
              key={u.id}
              className="flex items-center gap-3 px-4 py-2"
            >
              <Avatar f={u} size={44} />

              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">
                  {u.name}
                </div>

                <div className="text-xs text-neutral-400">
                  @{u.username}
                </div>
              </div>

              <button
                onClick={async () => {
                  const error = await addCloudFriend(u);

                  setFeedback(
                    error
                      ? {
                          text: error,
                          error: true,
                        }
                      : {
                          text: `Anfrage an @${u.username} gesendet.`,
                          error: false,
                        }
                  );

                  if (!error) {
                    setQ('');
                  }
                }}
                className="flex items-center gap-1 rounded-full bg-snap px-3 py-1.5 text-xs font-extrabold"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Hinzufügen
              </button>
            </div>
          ))}
        </section>
      )}

      {cloud && friends.length === 0 && !q && (
        <div className="mx-4 my-6 rounded-2xl bg-neutral-50 p-6 text-center">
          <div className="text-4xl">👋</div>

          <p className="mt-2 font-extrabold">
            Noch keine Freunde
          </p>

          <p className="text-sm text-neutral-500">
            Suche oben nach einem Benutzernamen, um Freunde hinzuzufügen.
          </p>
        </div>
      )}

      <ul className="pb-4">
        {list.map(f => {
          const m = last(f.id);

          return (
            <li key={f.id}>
              <button
                onClick={() => onOpen(f.id)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-neutral-50 active:bg-neutral-100"
              >
                <Avatar f={f} size={52} />

                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">
                    {f.name}
                  </div>

                  <div className="flex items-center gap-1.5 truncate text-sm text-neutral-500">
                    {f.newSnap ? (
                      <span className="flex items-center gap-1.5 font-semibold text-accent-red">
                        <Square className="h-3.5 w-3.5 fill-current" />
                        Neuer Snap
                      </span>
                    ) : f.unread ? (
                      <span className="flex items-center gap-1.5 font-semibold text-accent-blue">
                        <MessageSquare className="h-3.5 w-3.5 fill-current" />
                        {f.unread} neue{' '}
                        {f.unread === 1
                          ? 'Nachricht'
                          : 'Nachrichten'}
                      </span>
                    ) : m?.from === 'me' ? (
                      <span className="flex items-center gap-1.5 text-accent-purple">
                        <Send className="h-3.5 w-3.5" />
                        Gesendet
                      </span>
                    ) : (
                      <span className="truncate">
                        {m?.snap
                          ? 'Snap'
                          : m?.text ?? 'Tippe, um zu chatten'}
                      </span>
                    )}

                    {m && (
                      <span className="shrink-0 text-neutral-400">
                        · {ago(m.ts)}
                      </span>
                    )}
                  </div>
                </div>

                {f.streak > 0 && (
                  <span className="flex items-center gap-0.5 text-sm font-extrabold text-orange-500">
                    <Flame className="h-4 w-4 fill-current" />
                    {f.streak}
                  </span>
                )}
              </button>
            </li>
          );
        })}

        {list.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-neutral-400">
            Keine Freunde gefunden.
          </p>
        )}
      </ul>
    </div>
  );
}
