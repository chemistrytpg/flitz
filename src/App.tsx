import { useRef, useState } from 'react';
import { Camera, MessageCircle, Users, Zap, type LucideIcon, Compass } from 'lucide-react';
import { AuthProvider, useAuth } from './auth';
import AdminPanel from './components/AdminPanel';
import AuthScreen from './components/AuthScreen';
import Avatar from './components/Avatar';
import CameraView from './components/CameraView';
import ChatList from './components/ChatList';
import ChatWindow from './components/ChatWindow';
import ProfileModal from './components/ProfileModal';
import DiscoverView from './components/DiscoverView';
import ErrorBoundary from './components/ErrorBoundary';
import { CallProvider } from './call';
import ModerationWatcher from './components/ModerationWatcher';
import StoriesView from './components/StoriesView';
import StoryViewer from './components/StoryViewer';
import { StoreProvider, useStore } from './store';

type Tab = 'chat' | 'camera' | 'stories' | 'discover';

const NAV: { id: Tab; icon: LucideIcon; label: string }[] = [
  { id: 'chat', icon: MessageCircle, label: 'Chat' },
  { id: 'camera', icon: Camera, label: 'Kamera' },
  { id: 'stories', icon: Users, label: 'Stories' },
  { id: 'discover', icon: Compass, label: 'Entdecken' },
];

const TITLES: Record<Tab, string> = {
  chat: 'Chat',
  camera: '',
  stories: 'Stories',
  discover: 'Entdecken',
};

function Shell() {
  const s = useStore();

  const [tab, setTab] = useState<Tab>('camera');
  const [chat, setChat] = useState<string | null>(null);
  const [profile, setProfile] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const touch = useRef<number | null>(null);

  const idx = NAV.findIndex(n => n.id === tab);
  const dark = tab === 'camera' || tab === 'discover';

  const unread = s.friends.reduce(
    (a, f) => a + f.unread + (f.newSnap ? 1 : 0),
    0
  ) + s.pendingRequests + s.groups.reduce((a, g) => a + (g.unread ?? 0), 0);

  const go = (d: number) => {
    setTab(NAV[Math.min(NAV.length - 1, Math.max(0, idx + d))].id);
  };

  return (
    <div className="h-full w-full md:flex md:items-center md:justify-center md:p-6">
      <div
        className="relative mx-auto h-full w-full overflow-hidden overflow-clip bg-white md:h-[min(860px,100%)] md:w-[420px] md:rounded-[44px] md:border-[10px] md:border-neutral-900 md:shadow-2xl"
        onTouchStart={e => {
          touch.current = e.touches[0].clientX;
        }}
        onTouchEnd={e => {
          if (touch.current == null || editing) return;

          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;

          if (Math.abs(dx) > 70) {
            go(dx < 0 ? 1 : -1);
          }
        }}
      >
        <div
          className="flex h-full w-[400%] transition-transform duration-300 ease-out"
          style={{
            transform: `translateX(-${(idx * 100) / 4}%)`,
          }}
        >
          <section className="h-full w-1/4 pb-16 pt-14"><ErrorBoundary compact>
            <ChatList onOpen={setChat} friendsOpen={friendsOpen} onFriendsToggle={() => setFriendsOpen(o => !o)} /></ErrorBoundary>
          </section>

          <section className="h-full w-1/4"><ErrorBoundary compact>
            <CameraView
              active={tab === 'camera'}
              onSent={() => setTab('chat')}
              onEditing={setEditing}
            /></ErrorBoundary>
          </section>

          <section className="h-full w-1/4 pb-16 pt-14"><ErrorBoundary compact>
            <StoriesView
              onOpen={setViewer}
              onCamera={() => setTab('camera')}
            /></ErrorBoundary>
          </section>

          <section className="h-full w-1/4"><ErrorBoundary compact>
            <DiscoverView active={tab === 'discover'} onCamera={() => setTab('camera')} /></ErrorBoundary>
          </section>
        </div>

        {!editing && (
          <header
            className={`absolute inset-x-0 top-0 z-10 flex h-14 items-center justify-between px-4 ${
              dark ? 'text-white' : 'bg-white text-neutral-900'
            }`}
          >
            <button
              onClick={() => setProfile(true)}
              aria-label="Profil öffnen"
              className="relative rounded-full ring-2 ring-white/70"
            >
              <Avatar
                f={{ emoji: s.profile.emoji, avatarUrl: s.profile.avatarUrl, avatarConfig: s.profile.avatarConfig, color: '#FFFC00', name: s.profile.name }}
                size={36}
              />
              {s.pendingRequests > 0 && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-red-500" />}
            </button>

            <h1 className="text-lg font-extrabold">{TITLES[tab]}</h1>

            <div
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-extrabold ${
                dark ? 'bg-black/40' : 'bg-snap text-neutral-900'
              }`}
            >
              <Zap className="h-4 w-4 fill-current" />
              {s.profile.score}
            </div>
          </header>
        )}

        {!editing && (
          <nav
            className={`absolute inset-x-0 bottom-0 z-10 flex h-16 items-center justify-around ${
              dark
                ? 'bg-gradient-to-t from-black/60 to-transparent text-white'
                : 'border-t bg-white text-neutral-900'
            }`}
          >
            {NAV.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-label={label}
                aria-current={tab === id}
                className={`relative flex flex-col items-center gap-0.5 px-3 py-1 transition ${
                  tab === id ? '' : 'opacity-50'
                }`}
              >
                <span
                  className={`rounded-full p-1.5 transition ${
                    tab === id && !dark ? 'bg-snap' : ''
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </span>

                <span className="text-[11px] font-bold">{label}</span>

                {id === 'chat' && unread > 0 && (
                  <span className="absolute right-3 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-red px-1 text-[11px] font-extrabold text-white">
                    {unread}
                  </span>
                )}
              </button>
            ))}
          </nav>
        )}

        {chat && (
          <ChatWindow
            friendId={chat}
            onBack={() => setChat(null)}
          />
        )}

        {viewer && (
          <StoryViewer
            startAuthor={viewer}
            onClose={() => setViewer(null)}
          />
        )}

        {profile && (
          <ProfileModal
            onClose={() => setProfile(false)}
            onAdmin={() => setAdmin(true)}
            onFriends={() => { setTab('chat'); setFriendsOpen(true); }}
          />
        )}

        {admin && (
          <AdminPanel onClose={() => setAdmin(false)} />
        )}

        {s.notice && (
          <div
            role="status"
            className="absolute inset-x-3 top-3 z-[60] animate-pop rounded-2xl bg-neutral-900/95 px-4 py-3 text-sm font-semibold text-white shadow-lg"
          >
            {s.notice}
          </div>
        )}
      </div>
    </div>
  );
}

function Gate() {
  const a = useAuth();

  if (a.loading) {
    return (
      <div className="flex h-full items-center justify-center bg-snap">
        <Zap className="h-12 w-12 animate-pulse fill-current" />
      </div>
    );
  }

  if (!a.cloud) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-snap p-6">
        <div className="max-w-md rounded-2xl bg-white p-6 text-center">
          <h1 className="text-xl font-extrabold">
            Flitz nicht konfiguriert
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Die Supabase-Verbindung fehlt. Bitte überprüfe
            VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY.
          </p>
        </div>
      </div>
    );
  }

  if (!a.me) {
    return <AuthScreen />;
  }

  return (
    <ErrorBoundary>
      <StoreProvider key={a.me.id} me={a.me}>
        <CallProvider>
          <ModerationWatcher />
          <Shell />
        </CallProvider>
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
