-- Credi LIVE Studio: advisor hardening for FK indexes and RLS query plans.
create index if not exists chat_live_guest_invites_invitee_user_id_idx on public.chat_live_guest_invites(invitee_user_id);
create index if not exists chat_live_guest_invites_inviter_id_idx on public.chat_live_guest_invites(inviter_id);
create index if not exists chat_live_guests_user_id_idx on public.chat_live_guests(user_id);
create index if not exists chat_live_metric_events_actor_id_idx on public.chat_live_metric_events(actor_id);
create index if not exists chat_live_moderation_actions_actor_id_idx on public.chat_live_moderation_actions(actor_id);
create index if not exists chat_live_moderation_actions_target_message_id_idx on public.chat_live_moderation_actions(target_message_id);
create index if not exists chat_live_moderation_actions_target_user_id_idx on public.chat_live_moderation_actions(target_user_id);
create index if not exists chat_live_moderation_restrictions_created_by_idx on public.chat_live_moderation_restrictions(created_by);
create index if not exists chat_live_moderation_restrictions_user_id_idx on public.chat_live_moderation_restrictions(user_id);
create index if not exists chat_live_poll_votes_option_id_idx on public.chat_live_poll_votes(option_id);
create index if not exists chat_live_poll_votes_user_id_idx on public.chat_live_poll_votes(user_id);
create index if not exists chat_live_polls_created_by_idx on public.chat_live_polls(created_by);
create index if not exists chat_live_polls_room_id_idx on public.chat_live_polls(room_id);
create index if not exists chat_live_questions_answered_by_idx on public.chat_live_questions(answered_by);
create index if not exists chat_live_questions_user_id_idx on public.chat_live_questions(user_id);
create index if not exists chat_live_scene_sources_scene_id_idx on public.chat_live_scene_sources(scene_id);

drop policy if exists live_guests_host_all on public.chat_live_guests;
drop policy if exists live_guests_self_read on public.chat_live_guests;
create policy live_guests_select_host_or_self on public.chat_live_guests for select to authenticated
using (user_id=(select auth.uid()) or exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_guests_host_insert on public.chat_live_guests for insert to authenticated
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_guests_host_update on public.chat_live_guests for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_guests_host_delete on public.chat_live_guests for delete to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_moderation_restrictions_host_all on public.chat_live_moderation_restrictions;
drop policy if exists live_moderation_restrictions_self_read on public.chat_live_moderation_restrictions;
create policy live_moderation_restrictions_select_host_or_self on public.chat_live_moderation_restrictions for select to authenticated
using (user_id=(select auth.uid()) or exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_moderation_restrictions_host_insert on public.chat_live_moderation_restrictions for insert to authenticated
with check (created_by=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_moderation_restrictions_host_update on public.chat_live_moderation_restrictions for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (created_by=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_moderation_restrictions_host_delete on public.chat_live_moderation_restrictions for delete to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_polls_host_all on public.chat_live_polls;
drop policy if exists live_polls_live_read on public.chat_live_polls;
create policy live_polls_select_host_or_live on public.chat_live_polls for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())) or (status='open' and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live')));
create policy live_polls_host_insert on public.chat_live_polls for insert to authenticated
with check (created_by=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_polls_host_update on public.chat_live_polls for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (created_by=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_polls_host_delete on public.chat_live_polls for delete to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_poll_options_host_all on public.chat_live_poll_options;
drop policy if exists live_poll_options_live_read on public.chat_live_poll_options;
create policy live_poll_options_select_host_or_live on public.chat_live_poll_options for select to authenticated
using (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and (r.host_user_id=(select auth.uid()) or (p.status='open' and r.status='live'))));
create policy live_poll_options_host_insert on public.chat_live_poll_options for insert to authenticated
with check (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=(select auth.uid())));
create policy live_poll_options_host_update on public.chat_live_poll_options for update to authenticated
using (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=(select auth.uid())))
with check (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=(select auth.uid())));
create policy live_poll_options_host_delete on public.chat_live_poll_options for delete to authenticated
using (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_poll_votes_host_read on public.chat_live_poll_votes;
drop policy if exists live_poll_votes_self_read on public.chat_live_poll_votes;
drop policy if exists live_poll_votes_self_insert on public.chat_live_poll_votes;
create policy live_poll_votes_select_self_or_host on public.chat_live_poll_votes for select to authenticated
using (user_id=(select auth.uid()) or exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=(select auth.uid())));
create policy live_poll_votes_insert_self on public.chat_live_poll_votes for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and p.status='open' and r.status='live') and exists(select 1 from public.chat_live_poll_options o where o.id=option_id and o.poll_id=poll_id));

drop policy if exists live_guest_invites_host_all on public.chat_live_guest_invites;
create policy live_guest_invites_host_all on public.chat_live_guest_invites for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (inviter_id=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_questions_insert_self on public.chat_live_questions;
drop policy if exists live_questions_read_public_or_host on public.chat_live_questions;
drop policy if exists live_questions_host_update on public.chat_live_questions;
create policy live_questions_insert_self on public.chat_live_questions for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live'));
create policy live_questions_read_public_or_host on public.chat_live_questions for select to authenticated
using (user_id=(select auth.uid()) or (status in ('approved','answered') and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live')) or exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_questions_host_update on public.chat_live_questions for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_moderation_host_all on public.chat_live_moderation_actions;
create policy live_moderation_host_all on public.chat_live_moderation_actions for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (actor_id=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_scenes_host_all on public.chat_live_scenes;
create policy live_scenes_host_all on public.chat_live_scenes for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_scene_sources_host_all on public.chat_live_scene_sources;
create policy live_scene_sources_host_all on public.chat_live_scene_sources for all to authenticated
using (exists(select 1 from public.chat_live_scenes s join public.chat_live_rooms r on r.id=s.room_id where s.id=scene_id and r.host_user_id=(select auth.uid())))
with check (exists(select 1 from public.chat_live_scenes s join public.chat_live_rooms r on r.id=s.room_id where s.id=scene_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_recordings_host_read on public.chat_live_recordings;
drop policy if exists live_recordings_host_insert on public.chat_live_recordings;
drop policy if exists live_recordings_host_update on public.chat_live_recordings;
create policy live_recordings_host_read on public.chat_live_recordings for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_recordings_host_insert on public.chat_live_recordings for insert to authenticated
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
create policy live_recordings_host_update on public.chat_live_recordings for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));

drop policy if exists live_metrics_host_read on public.chat_live_metric_events;
create policy live_metrics_host_read on public.chat_live_metric_events for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
drop policy if exists live_metric_events_authenticated_insert on public.chat_live_metric_events;
create policy live_metric_events_authenticated_insert on public.chat_live_metric_events for insert to authenticated
with check (actor_id=(select auth.uid()) and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live'));
drop policy if exists live_metrics_snapshot_host_read on public.chat_live_metric_snapshots;
create policy live_metrics_snapshot_host_read on public.chat_live_metric_snapshots for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=(select auth.uid())));
