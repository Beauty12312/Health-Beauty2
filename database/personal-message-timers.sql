-- Personal timers: explicit 0 is off; NULL preserves legacy client behavior.
-- Additive migration: legacy expiry behavior preserved for clients that omit the new column.
begin;
alter table public.beauty_mail_messages add column if not exists personal_timer_seconds integer check (personal_timer_seconds between 0 and 86400);
alter table public.beauty_mail_messages add column if not exists timer_recipients uuid[];
alter table public.beauty_mail_messages add column if not exists timer_mode text check (timer_mode in ('shared','personal'));
grant select (personal_timer_seconds,timer_recipients,timer_mode), insert (personal_timer_seconds,timer_mode) on public.beauty_mail_messages to authenticated;

create or replace function beauty_mail_internal.prepare_message()
returns trigger language plpgsql set search_path to '' as $function$
declare secs integer; roster uuid[];
begin
 if tg_op='INSERT' then
  select timer_seconds,members into strict secs,roster from public.beauty_mail_rooms where id=new.room_id;
  new.created_at=now();
  if new.timer_mode='shared' then new.personal_timer_seconds=secs; end if;
  if new.personal_timer_seconds is null then
   new.timer_recipients=null;
   new.expires_at=case when secs>0 then now()+make_interval(secs=>secs) else null end;
  else
   new.expires_at=null;
   new.timer_recipients=case when new.personal_timer_seconds>0 then array_remove(roster,new.sender_id) else null end;
  end if;
  if new.reply_id is not null and not exists(select 1 from public.beauty_mail_messages where id=new.reply_id and room_id=new.room_id) then raise exception 'Invalid reply'; end if;
 else
  if new.id is distinct from old.id or new.room_id is distinct from old.room_id or new.sender_id is distinct from old.sender_id or new.created_at is distinct from old.created_at or new.expires_at is distinct from old.expires_at or new.personal_timer_seconds is distinct from old.personal_timer_seconds or new.timer_recipients is distinct from old.timer_recipients or new.timer_mode is distinct from old.timer_mode then raise exception 'Immutable message metadata'; end if;
  if new.body is distinct from old.body then new.edited_at=now(); end if;
 end if;
 return new;
end $function$;

-- A narrowly scoped helper avoids circular message/receipt RLS evaluation.
create or replace function beauty_mail_internal.personal_message_visible(mid uuid, sender uuid, sent_at timestamptz, seconds integer, recipients uuid[])
returns boolean language sql stable security definer set search_path to '' as $$
 select case when auth.uid() is null then false
  when coalesce(seconds,0)=0 then true
  when sender=auth.uid() then sent_at+make_interval(secs=>seconds)>now()
  when auth.uid()=any(recipients) then not exists (
    select 1 from public.beauty_mail_receipts r where r.message_id=mid and r.user_id=auth.uid()
      and r.read_at is not null and r.read_at+make_interval(secs=>seconds)<=now())
  else false end
$$;
revoke all on function beauty_mail_internal.personal_message_visible(uuid,uuid,timestamptz,integer,uuid[]) from public,anon;
grant execute on function beauty_mail_internal.personal_message_visible(uuid,uuid,timestamptz,integer,uuid[]) to authenticated;

alter policy mail_message_read on public.beauty_mail_messages using (
 (expires_at is null or expires_at>now())
 and exists(select 1 from public.beauty_mail_rooms r where r.id=beauty_mail_messages.room_id and (select auth.uid())=any(r.members))
 and beauty_mail_internal.personal_message_visible(id,sender_id,created_at,personal_timer_seconds,timer_recipients)
);
-- Server controls first read timestamp. Clients cannot reset or backdate it.
create or replace function beauty_mail_internal.freeze_first_read()
returns trigger language plpgsql set search_path to '' as $$
begin
 if tg_op='INSERT' then
  new.delivered_at=now();
  if new.read_at is not null then new.read_at=now(); end if;
 else
  if new.message_id is distinct from old.message_id or new.user_id is distinct from old.user_id then raise exception 'Immutable receipt identity'; end if;
  new.delivered_at=old.delivered_at;
  new.read_at=case when old.read_at is not null then old.read_at when new.read_at is not null then now() else null end;
 end if;
 return new;
end $$;
drop trigger if exists beauty_mail_first_read_guard on public.beauty_mail_receipts;
create trigger beauty_mail_first_read_guard before insert or update on public.beauty_mail_receipts for each row execute function beauty_mail_internal.freeze_first_read();
-- Ensure a timed message cannot be edited after its sender-side deadline.
alter policy mail_message_edit on public.beauty_mail_messages using (
 sender_id=(select auth.uid()) and (expires_at is null or expires_at>now())
 and (coalesce(personal_timer_seconds,0)=0 or created_at+make_interval(secs=>personal_timer_seconds)>now())
 and exists(select 1 from public.beauty_mail_rooms r where r.id=beauty_mail_messages.room_id and (select auth.uid())=any(r.members))
);
-- A sender must not bypass the message visibility policy via the upload-path fallback.
-- Only use this helper for paths owned by the caller; it returns no message content.
create or replace function beauty_mail_internal.own_media_is_linked(p text)
returns boolean language sql stable security definer set search_path to '' as $media_guard$
 select case when auth.uid() is null or split_part(p,'/',2)<>auth.uid()::text then true
 else exists(select 1 from public.beauty_mail_messages m where m.body=p and m.media_type in ('image','video','audio')) end
$media_guard$;
revoke all on function beauty_mail_internal.own_media_is_linked(text) from public,anon;
grant execute on function beauty_mail_internal.own_media_is_linked(text) to authenticated;
alter policy beauty_mail_media_read on storage.objects using (
 bucket_id='beauty-mail-media' and (
 exists(select 1 from public.beauty_mail_messages m where m.body=objects.name and m.media_type in ('image','video','audio'))
 or (split_part(name,'/',2)=(select auth.uid())::text and not beauty_mail_internal.own_media_is_linked(name)
 and exists(select 1 from public.beauty_mail_rooms r where r.id::text=split_part(objects.name,'/',1) and (select auth.uid())=any(r.members)))
 )
);
alter policy beauty_mail_media_remove on storage.objects using (
 bucket_id='beauty-mail-media' and split_part(name,'/',2)=(select auth.uid())::text
 and not beauty_mail_internal.own_media_is_linked(name)
);
commit;
-- IMPORTANT: Existing global-expiry cron is retained; new personal messages have expires_at NULL.
-- A separate tested cleanup job must delete only after every original recipient's expiry
-- and remove media through Storage API. Never delete storage.objects directly.
-- Signed media URLs and explicit delete-for-everyone need separate security testing.
