-- Flitz profile photos and editable avatars
alter table public.profiles add column if not exists avatar_url text;

drop policy if exists "profile owner can update own profile" on public.profiles;
create policy "profile owner can update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatar-images', 'avatar-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable" on storage.objects
  for select using (bucket_id = 'avatar-images');
drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar" on storage.objects
  for insert to authenticated with check (bucket_id = 'avatar-images' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar" on storage.objects
  for update to authenticated using (bucket_id = 'avatar-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatar-images' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar" on storage.objects
  for delete to authenticated using (bucket_id = 'avatar-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Friend suggestions also return the avatar URL.
drop function if exists public.suggest_friends(integer);
create function public.suggest_friends(limit_count integer default 8)
returns table(id uuid, username text, display_name text, emoji text, avatar_url text, mutual_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name, p.emoji, p.avatar_url,
         count(distinct mine.friend_id) as mutual_count
  from profiles p
  join friendships theirs on theirs.user_id = p.id
  join friendships mine on mine.friend_id = theirs.friend_id
  where mine.user_id = auth.uid() and p.id <> auth.uid() and not p.banned
    and not exists(select 1 from friendships f where f.user_id = auth.uid() and f.friend_id = p.id)
    and not exists(select 1 from blocks b where (b.blocker_id = auth.uid() and b.blocked_id = p.id) or (b.blocker_id = p.id and b.blocked_id = auth.uid()))
    and not exists(select 1 from friend_requests r where r.status = 'pending' and ((r.sender_id = auth.uid() and r.receiver_id = p.id) or (r.sender_id = p.id and r.receiver_id = auth.uid())))
  group by p.id, p.username, p.display_name, p.emoji, p.avatar_url
  order by mutual_count desc, p.username asc
  limit greatest(1, least(coalesce(limit_count, 8), 20));
$$;
grant execute on function public.suggest_friends(integer) to authenticated;
