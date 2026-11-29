-- "Automatically expose new tables" is off (intentionally, for tighter
-- control), which means PostgREST never got a table-level GRANT for our
-- tables — and Postgres checks GRANTs before RLS policies even apply.
-- RLS still does the real per-row authorization; this just lets the
-- `authenticated` role reach the tables at all. `anon` is deliberately
-- left out since every table here is private to a signed-in user.
grant usage on schema public to authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.tags to authenticated;
grant select, insert, update, delete on public.prayers to authenticated;
grant select, insert, update, delete on public.prayer_tags to authenticated;
grant select, insert, update, delete on public.prayer_updates to authenticated;
grant select, insert, update, delete on public.ai_reflections to authenticated;
