-- Signup now passes display_name via auth options.data; read it back out
-- of raw_user_meta_data when creating the profile row.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');

  insert into public.tags (user_id, name, hue, is_default)
  values
    (new.id, 'Thanksgiving', 45, true),
    (new.id, 'Intercession', 220, true),
    (new.id, 'Confession', 0, true),
    (new.id, 'Petition', 160, true);

  return new;
end;
$$;
