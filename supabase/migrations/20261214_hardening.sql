-- Flitz: Sicherheit und Feinschliff (im SQL Editor einmal ausführen)

-- 1) WICHTIG: Nutzer dürfen an ihrem Profil nur Anzeigename, Emoji und Bild ändern.
--    Ohne diese Zeilen könnte jeder sich selbst zum Admin machen oder eine Sperre aufheben.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, emoji, avatar_url) on public.profiles to authenticated;

-- 2) Eingaben begrenzen
do $$ begin
  alter table public.profiles add constraint profiles_display_name_len check (display_name is null or char_length(display_name) <= 40) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint profiles_avatar_url_host check (avatar_url is null or avatar_url ~ '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/avatar-images/') not valid;
exception when duplicate_object then null; end $$;

-- 3) Anfragen-Spam begrenzen (max. 30 offene ausgehende Anfragen)
create or replace function public.send_friend_request(target_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Bitte anmelden.'; end if;
  if target_id = auth.uid() then raise exception 'Du kannst dir selbst keine Anfrage senden.'; end if;
  if coalesce((select banned from profiles where id = auth.uid()), true) then raise exception 'Konto gesperrt.'; end if;
  if not exists (select 1 from profiles where id = target_id and not banned) then raise exception 'Nutzer nicht gefunden.'; end if;
  if exists (select 1 from blocks where (blocker_id = auth.uid() and blocked_id = target_id) or (blocker_id = target_id and blocked_id = auth.uid())) then raise exception 'Anfrage nicht möglich.'; end if;
  if exists (select 1 from friendships where user_id = auth.uid() and friend_id = target_id) then raise exception 'Ihr seid bereits befreundet.'; end if;
  if exists (select 1 from friend_requests where status = 'pending' and ((sender_id = auth.uid() and receiver_id = target_id) or (sender_id = target_id and receiver_id = auth.uid()))) then
    raise exception 'Zwischen euch besteht bereits eine offene Anfrage.';
  end if;
  if (select count(*) from friend_requests where sender_id = auth.uid() and status = 'pending') >= 30 then
    raise exception 'Du hast zu viele offene Anfragen. Warte, bis einige beantwortet sind.';
  end if;
  insert into friend_requests (sender_id, receiver_id) values (auth.uid(), target_id);
end $$;
grant execute on function public.send_friend_request(uuid) to authenticated;

-- 4) Konto löschen auch ohne Edge Function (Fallback)
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.users where id = auth.uid();
end $$;
grant execute on function public.delete_my_account() to authenticated;

-- 5) Echtzeit für Freundschaftsanfragen
do $$ begin
  alter publication supabase_realtime add table public.friend_requests;
exception when duplicate_object then null; end $$;
