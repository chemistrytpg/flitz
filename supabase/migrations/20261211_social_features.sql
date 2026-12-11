-- Flitz social features: friend requests, suggestions and friend removal.
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (sender_id <> receiver_id)
);
create unique index if not exists friend_requests_one_pending_pair
  on public.friend_requests (least(sender_id, receiver_id), greatest(sender_id, receiver_id))
  where status = 'pending';
create index if not exists friend_requests_receiver_pending on public.friend_requests(receiver_id, created_at desc) where status='pending';
alter table public.friend_requests enable row level security;
drop policy if exists "friend requests participants read" on public.friend_requests;
create policy "friend requests participants read" on public.friend_requests for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());

create or replace function public.send_friend_request(target_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Bitte anmelden.'; end if;
  if target_id = auth.uid() then raise exception 'Du kannst dir selbst keine Anfrage senden.'; end if;
  if coalesce((select banned from profiles where id=auth.uid()), true) then raise exception 'Konto gesperrt.'; end if;
  if not exists (select 1 from profiles where id=target_id and not banned) then raise exception 'Nutzer nicht gefunden.'; end if;
  if exists (select 1 from blocks where (blocker_id=auth.uid() and blocked_id=target_id) or (blocker_id=target_id and blocked_id=auth.uid())) then raise exception 'Anfrage nicht möglich.'; end if;
  if exists (select 1 from friendships where user_id=auth.uid() and friend_id=target_id) then raise exception 'Ihr seid bereits befreundet.'; end if;
  if exists (select 1 from friend_requests where status='pending' and ((sender_id=auth.uid() and receiver_id=target_id) or (sender_id=target_id and receiver_id=auth.uid()))) then
    raise exception 'Zwischen euch besteht bereits eine offene Anfrage.';
  end if;
  insert into friend_requests(sender_id,receiver_id) values(auth.uid(),target_id);
end $$;

create or replace function public.respond_friend_request(request_id uuid, accept_request boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r friend_requests;
begin
  select * into r from friend_requests where id=request_id and receiver_id=auth.uid() and status='pending' for update;
  if r.id is null then raise exception 'Anfrage nicht gefunden.'; end if;
  update friend_requests set status=case when accept_request then 'accepted' else 'declined' end, responded_at=now() where id=request_id;
  if accept_request then
    if exists (select 1 from blocks where (blocker_id=r.sender_id and blocked_id=r.receiver_id) or (blocker_id=r.receiver_id and blocked_id=r.sender_id)) then raise exception 'Freundschaft nicht möglich.'; end if;
    insert into friendships(user_id,friend_id) values(r.sender_id,r.receiver_id),(r.receiver_id,r.sender_id) on conflict do nothing;
  end if;
end $$;

create or replace function public.remove_friend(target_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from friendships where (user_id=auth.uid() and friend_id=target_id) or (user_id=target_id and friend_id=auth.uid());
end $$;

create or replace function public.suggest_friends(limit_count integer default 8)
returns table(id uuid, username text, display_name text, emoji text, mutual_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id,p.username,p.display_name,p.emoji,count(distinct mine.friend_id) as mutual_count
  from profiles p
  join friendships theirs on theirs.user_id=p.id
  join friendships mine on mine.friend_id=theirs.friend_id
  where mine.user_id=auth.uid() and p.id<>auth.uid() and not p.banned
    and not exists(select 1 from friendships f where f.user_id=auth.uid() and f.friend_id=p.id)
    and not exists(select 1 from blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=auth.uid()))
    and not exists(select 1 from friend_requests r where r.status='pending' and ((r.sender_id=auth.uid() and r.receiver_id=p.id) or (r.sender_id=p.id and r.receiver_id=auth.uid())))
  group by p.id,p.username,p.display_name,p.emoji
  order by mutual_count desc, p.username asc
  limit greatest(1,least(coalesce(limit_count,8),20));
$$;

grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_friend_request(uuid,boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.suggest_friends(integer) to authenticated;
