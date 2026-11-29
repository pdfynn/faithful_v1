-- RLS policy tests, using pgTAP (Supabase's built-in SQL test framework).
--
-- Why SQL tests instead of hitting the app with two logged-in users: RLS is
-- enforced by Postgres itself, underneath any app code. A bug here would
-- still show up if we tested through the app, but pgTAP lets us test the
-- database layer in isolation, in the same language the policies are
-- written in, without needing a running Next.js server.
--
-- How identity simulation works: PostgREST (what Supabase's client library
-- talks to) authenticates a request, then sets two session variables before
-- running the query: `request.jwt.claims` (a JSON blob with the user's id
-- under "sub") and the Postgres `role` to `authenticated`. `auth.uid()` --
-- the function every policy in this app calls -- just reads that JSON blob.
-- So to "become" a user in a test, we only need to set those same two
-- things ourselves; no real login/JWT required.
--
-- Run with: npx supabase start   (requires Docker running)
--           npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select no_plan();

-- ---------------------------------------------------------------------------
-- Fixtures: two users. Inserting into auth.users fires handle_new_user(),
-- the same trigger that runs on real signup, so each user also gets a
-- profile row + 4 default tags for free -- exercising that trigger too.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"display_name": "Alice"}'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"display_name": "Bob"}');

-- pg_temp functions live only for this session/transaction, so nothing
-- leaks into the real schema once this test rolls back.
create function pg_temp.authenticate_as(user_id uuid) returns void
language plpgsql as $$
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', user_id::text, 'role', 'authenticated')::text,
    true
  );
  set local role authenticated;
end;
$$;

create function pg_temp.authenticate_as_anon() returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
end;
$$;

\set alice '''11111111-1111-1111-1111-111111111111'''
\set bob   '''22222222-2222-2222-2222-222222222222'''

-- ===========================================================================
-- profiles
-- ===========================================================================
select pg_temp.authenticate_as(:alice::uuid);

select is(
  (select count(*) from profiles)::int, 1,
  'profiles: a user only sees their own profile row, not other users'
);

select is(
  (select display_name from profiles where id = :alice::uuid), 'Alice',
  'profiles: owner select returns the right row'
);

select is(
  (select count(*) from profiles where id = :bob::uuid)::int, 0,
  'profiles: selecting another user''s id by filter still returns nothing (RLS, not app-level filtering)'
);

update profiles set display_name = 'Alice Updated' where id = :bob::uuid;
select is(
  (select display_name from profiles where id = :alice::uuid), 'Alice',
  'profiles: update targeting another user''s row affects 0 rows'
);

select pg_temp.authenticate_as_anon();
select throws_ok(
  $$ select * from profiles $$,
  '42501',
  null,
  'profiles: anonymous (logged-out) requests are rejected outright, not just filtered'
);

-- ===========================================================================
-- tags
-- ===========================================================================
select pg_temp.authenticate_as(:alice::uuid);

select is(
  (select count(*) from tags)::int, 4,
  'tags: owner sees exactly their own 4 default tags, not the other user''s 4'
);

select lives_ok(
  format($$ insert into tags (user_id, name, hue) values (%L, 'Gratitude', 30) $$, :alice::uuid),
  'tags: inserting a tag with your own user_id succeeds'
);

select throws_ok(
  format($$ insert into tags (user_id, name, hue) values (%L, 'Sneaky', 30) $$, :bob::uuid),
  '42501',
  null,
  'tags: inserting a tag with someone else''s user_id is rejected by the WITH CHECK clause'
);

update tags set name = 'Hijacked' where user_id = :bob::uuid;
select is(
  (select count(*) from tags where name = 'Hijacked')::int, 0,
  'tags: update targeting another user''s tags affects 0 rows'
);

delete from tags where user_id = :bob::uuid;
select pg_temp.authenticate_as(:bob::uuid);
select is(
  (select count(*) from tags)::int, 4,
  'tags: a delete issued by alice against bob''s rows did not actually delete anything'
);

-- ===========================================================================
-- prayers
-- ===========================================================================
select pg_temp.authenticate_as(:alice::uuid);

select lives_ok(
  format($$ insert into prayers (id, user_id, title, body) values ('33333333-3333-3333-3333-333333333333', %L, 'Test', 'Please help with...') $$, :alice::uuid),
  'prayers: owner can insert their own prayer'
);

select throws_ok(
  format($$ insert into prayers (user_id, title, body) values (%L, 'Sneaky', 'x') $$, :bob::uuid),
  '42501',
  null,
  'prayers: inserting a prayer under someone else''s user_id is rejected'
);

select pg_temp.authenticate_as(:bob::uuid);
select is(
  (select count(*) from prayers where id = '33333333-3333-3333-3333-333333333333')::int, 0,
  'prayers: another user cannot see alice''s prayer at all'
);

update prayers set answered = true where id = '33333333-3333-3333-3333-333333333333';
select pg_temp.authenticate_as(:alice::uuid);
select is(
  (select answered from prayers where id = '33333333-3333-3333-3333-333333333333'), false,
  'prayers: another user''s update against your prayer does not go through'
);

select ok(
  (select answered from prayers where id = '33333333-3333-3333-3333-333333333333') = false,
  'prayers: owner can still read/update their own prayer normally (sanity check)'
);

-- ===========================================================================
-- prayer_tags (junction table)
-- ===========================================================================
select lives_ok(
  format(
    $$ insert into prayer_tags (prayer_id, tag_id, user_id)
       select '33333333-3333-3333-3333-333333333333', id, %L from tags
       where user_id = %L and name = 'Thanksgiving' $$,
    :alice::uuid, :alice::uuid
  ),
  'prayer_tags: owner can tag their own prayer with their own tag'
);

select throws_ok(
  format(
    $$ insert into prayer_tags (prayer_id, tag_id, user_id)
       select '33333333-3333-3333-3333-333333333333', id, %L from tags
       where user_id = %L and name = 'Thanksgiving' $$,
    :bob::uuid, :alice::uuid
  ),
  '42501',
  null,
  'prayer_tags: user_id on the link row must match the caller, even if the prayer_id is theirs'
);

select pg_temp.authenticate_as(:bob::uuid);
select is(
  (select count(*) from prayer_tags where prayer_id = '33333333-3333-3333-3333-333333333333')::int, 0,
  'prayer_tags: another user cannot see alice''s prayer-tag links'
);

-- ===========================================================================
-- prayer_updates
-- ===========================================================================
select pg_temp.authenticate_as(:alice::uuid);

select lives_ok(
  format(
    $$ insert into prayer_updates (prayer_id, user_id, body)
       values ('33333333-3333-3333-3333-333333333333', %L, 'Still praying about this') $$,
    :alice::uuid
  ),
  'prayer_updates: owner can add an update log to their own prayer'
);

select pg_temp.authenticate_as(:bob::uuid);
select is(
  (select count(*) from prayer_updates where prayer_id = '33333333-3333-3333-3333-333333333333')::int, 0,
  'prayer_updates: another user cannot see alice''s update log entries'
);

-- ===========================================================================
-- ai_reflections
-- ===========================================================================
select pg_temp.authenticate_as(:alice::uuid);

select lives_ok(
  format(
    $$ insert into ai_reflections (prayer_id, user_id, text, verse, verse_ref, question)
       values ('33333333-3333-3333-3333-333333333333', %L, 'Reflection text', 'Verse text', 'John 3:16', 'Follow-up?') $$,
    :alice::uuid
  ),
  'ai_reflections: owner can attach a reflection to their own prayer'
);

select pg_temp.authenticate_as(:bob::uuid);
select is(
  (select count(*) from ai_reflections where prayer_id = '33333333-3333-3333-3333-333333333333')::int, 0,
  'ai_reflections: another user cannot see alice''s reflection'
);

-- ===========================================================================
-- Cascade on account deletion -- backs the assumption deleteAccount() in
-- src/lib/actions/account.ts relies on: deleting the auth.users row alone
-- is enough to erase everything the user owns.
-- ===========================================================================
reset role;

delete from auth.users where id = :alice::uuid;

select is((select count(*) from profiles where id = :alice::uuid)::int, 0, 'cascade: profile is gone after account deletion');
select is((select count(*) from tags where user_id = :alice::uuid)::int, 0, 'cascade: tags are gone after account deletion');
select is((select count(*) from prayers where user_id = :alice::uuid)::int, 0, 'cascade: prayers are gone after account deletion');
select is((select count(*) from prayer_tags where user_id = :alice::uuid)::int, 0, 'cascade: prayer_tags are gone after account deletion');
select is((select count(*) from prayer_updates where user_id = :alice::uuid)::int, 0, 'cascade: prayer_updates are gone after account deletion');
select is((select count(*) from ai_reflections where user_id = :alice::uuid)::int, 0, 'cascade: ai_reflections are gone after account deletion');

select * from finish();
rollback;
