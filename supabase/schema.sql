-- Flitz: Datenbank-Schema (im Supabase SQL Editor einmal komplett ausführen)

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text,
  emoji text not null default '😎',
  role text not null default 'user' check (role in ('user','admin')),
  banned boolean not null default false,
  score int not null default 0,
  created_at timestamptz not null default now()
);
create table public.friendships (
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id), check (user_id <> friend_id)
);
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  primary key (blocker_id, blocked_id), check (blocker_id <> blocked_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  text text check (char_length(text) <= 2000),
  image text check (char_length(image) <= 1500000),
  ephemeral boolean not null default false,
  opened boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (text is not null or image is not null)
);
create index on public.messages (recipient_id, created_at desc);
create index on public.messages (sender_id, created_at desc);
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  image text not null check (char_length(image) <= 1500000),
  created_at timestamptz not null default now()
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  message_id uuid,
  reason text not null,
  details text,
  snapshot_text text,
  snapshot_image text,
  status text not null default 'open' check (status in ('open','dismissed','actioned')),
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- Hilfsfunktionen
create function public.is_admin() returns boolean language sql security definer set search_path = public stable as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not banned) $$;

create function public.can_message(sender uuid, recipient uuid) returns boolean language sql security definer set search_path = public stable as
$$ select exists (select 1 from friendships where user_id = sender and friend_id = recipient)
   and not exists (select 1 from blocks where (blocker_id = recipient and blocked_id = sender) or (blocker_id = sender and blocked_id = recipient))
   and not coalesce((select banned from profiles where id = sender), false) $$;

create function public.username_available(u text) returns boolean language sql security definer set search_path = public as
$$ select not exists (select 1 from profiles where username = lower(u)) $$;
grant execute on function public.username_available(text) to anon, authenticated;

-- Profil automatisch bei Registrierung anlegen
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare emojis text[] := array['🦊','🐼','🐸','🦁','🐙','🦄','🐧','🐯','🦉','🐳'];
begin
  insert into profiles (id, username, display_name, emoji)
  values (new.id, lower(new.raw_user_meta_data->>'username'), new.raw_user_meta_data->>'username',
          emojis[1 + floor(random() * array_length(emojis, 1))::int]);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Aktionen als sichere Funktionen (Clients dürfen diese Tabellen nicht direkt ändern)
create function public.add_friend(fid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if fid = auth.uid() then raise exception 'Das bist du selbst.'; end if;
  if coalesce((select banned from profiles where id = auth.uid()), true) then raise exception 'Konto gesperrt.'; end if;
  if exists (select 1 from blocks where (blocker_id = fid and blocked_id = auth.uid()) or (blocker_id = auth.uid() and blocked_id = fid)) then
    raise exception 'Hinzufügen nicht möglich.';
  end if;
  insert into friendships (user_id, friend_id) values (auth.uid(), fid), (fid, auth.uid()) on conflict do nothing;
end $$;

create function public.block_user(uid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into blocks (blocker_id, blocked_id) values (auth.uid(), uid) on conflict do nothing;
  delete from friendships where (user_id = auth.uid() and friend_id = uid) or (user_id = uid and friend_id = auth.uid());
end $$;

create function public.mark_read(fid uuid) returns void language sql security definer set search_path = public as
$$ update messages set read_at = now() where sender_id = fid and recipient_id = auth.uid() and read_at is null $$;

create function public.open_message(mid uuid) returns void language sql security definer set search_path = public as
$$ update messages set opened = true where id = mid and recipient_id = auth.uid() $$;

create function public.bump_score(n int) returns void language sql security definer set search_path = public as
$$ update profiles set score = score + least(greatest(n, 0), 10) where id = auth.uid() $$;

create function public.admin_resolve_report(rid uuid, act text) returns void language plpgsql security definer set search_path = public as $$
declare r reports;
begin
  if not is_admin() then raise exception 'Keine Berechtigung.'; end if;
  select * into r from reports where id = rid;
  if r.id is null then raise exception 'Meldung nicht gefunden.'; end if;
  if act = 'ban' then update profiles set banned = true where id = r.reported_id;
  elsif act = 'delete_message' and r.message_id is not null then delete from messages where id = r.message_id;
  end if;
  update reports set status = case when act = 'dismiss' then 'dismissed' else 'actioned' end,
    resolved_by = auth.uid(), resolved_at = now() where id = rid;
end $$;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.messages enable row level security;
alter table public.stories enable row level security;
alter table public.reports enable row level security;

create policy "profiles lesen" on public.profiles for select to authenticated using (true);
create policy "eigene freunde lesen" on public.friendships for select to authenticated using (user_id = auth.uid());
create policy "eigene blocks lesen" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "eigene nachrichten lesen" on public.messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "nachrichten senden" on public.messages for insert to authenticated with check (sender_id = auth.uid() and public.can_message(sender_id, recipient_id));
create policy "stories lesen" on public.stories for select to authenticated using (
  created_at > now() - interval '24 hours' and (user_id = auth.uid() or exists (select 1 from friendships f where f.user_id = auth.uid() and f.friend_id = stories.user_id)));
create policy "stories posten" on public.stories for insert to authenticated with check (
  user_id = auth.uid() and not coalesce((select banned from profiles where id = auth.uid()), true));
create policy "melden" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "admin liest meldungen" on public.reports for select to authenticated using (public.is_admin());

-- Echtzeit für neue Nachrichten
alter publication supabase_realtime add table public.messages;

-- Erste Admin-Person festlegen (Benutzernamen anpassen, nach der Registrierung ausführen):
-- update public.profiles set role = 'admin' where username = 'dein_benutzername';
