-- Fix: handle_new_user failed whenever signup metadata omitted `role`
-- entirely (e.g. scripts/seed-admin.mjs, the /admin/admins create-admin
-- flow) — `raw_user_meta_data ->> 'role'` is NULL in that case, and
-- PL/pgSQL's `if <null> then` raises "argument of IF must not be null"
-- instead of evaluating false, so auth.users insert failed outright
-- ("Database error creating new user"). Coalesce to 'student' first.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text := coalesce(new.raw_user_meta_data ->> 'role', 'student');
begin
  if meta_role not in ('student', 'employer') then
    meta_role := 'student';
  end if;

  insert into public.profiles (id, role, full_name, faculty_id)
  values (
    new.id,
    meta_role,
    new.raw_user_meta_data ->> 'full_name',
    nullif(new.raw_user_meta_data ->> 'faculty_id', '')::bigint
  );
  return new;
end;
$$;
