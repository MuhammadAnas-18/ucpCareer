-- UCP CSO Job Portal — initial schema, RLS, triggers, seed data.
--
-- Admin accounts are NEVER created through public sign-up, magic links, or
-- email invites. The only two ways an admin row can exist:
--   1. scripts/seed-admin.ts — one-off script (service-role key) that creates
--      the first admin account with a password you set.
--   2. The in-app "Manage admins" module at /admin/admins — an existing admin
--      creates additional admins directly with an email + password (no
--      invite email, no magic link).
-- Both paths go through Supabase's admin.createUser() API with the password
-- supplied up front, then explicitly promote the resulting profile to role
-- 'admin' using the service-role key (see below for why this two-step dance
-- is necessary).

-- ============================================================================
-- TABLES
-- ============================================================================

create table public.faculties (
  id bigserial primary key,
  name text unique not null
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('student', 'employer', 'admin')),
  full_name text,
  faculty_id bigint references public.faculties(id),
  created_at timestamptz not null default now()
);

create table public.employers (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null,
  website text,
  contact_person text,
  contact_phone text,
  status text not null check (status in ('pending', 'approved', 'rejected')) default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.job_postings (
  id bigserial primary key,
  employer_id bigint not null references public.employers(id) on delete cascade,
  title text not null,
  description text not null,
  eligibility_criteria text,
  job_type text not null check (job_type in ('job', 'internship')),
  location text,
  faculty_id bigint references public.faculties(id),
  start_date date not null,
  end_date date not null,
  status text not null check (status in ('pending', 'approved', 'rejected')) default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint job_postings_dates_check check (end_date >= start_date)
);

create table public.applications (
  id bigserial primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  job_posting_id bigint not null references public.job_postings(id) on delete cascade,
  resume_path text not null,
  ats_score smallint check (ats_score between 0 and 100),
  applied_at timestamptz not null default now(),
  unique (student_id, job_posting_id)
);

create index job_postings_status_idx on public.job_postings (status);
create index job_postings_faculty_idx on public.job_postings (faculty_id);
create index job_postings_employer_idx on public.job_postings (employer_id);
create index applications_job_posting_idx on public.applications (job_posting_id);
create index employers_status_idx on public.employers (status);

-- ============================================================================
-- HELPER FUNCTIONS (security definer — avoid recursive RLS on `profiles`)
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.approved_employer_id()
returns bigint
language sql
security definer
set search_path = public
stable
as $$
  select id from public.employers where user_id = auth.uid() and status = 'approved';
$$;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- New auth.users row -> corresponding profiles row.
-- Role comes from signup metadata but is CLAMPED to student/employer here:
-- public sign-up can never grant itself 'admin', no matter what metadata a
-- client sends to auth.signUp(). Admin promotion only ever happens
-- separately, after this trigger runs, via a service-role UPDATE (which
-- `prevent_role_escalation` below allows because it checks auth.role() =
-- 'service_role').
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text := new.raw_user_meta_data ->> 'role';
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Block role escalation: a user's own "update own profile" RLS permission
-- must never let them flip role -> 'admin' (or student -> employer). Only a
-- service-role request (the admin-creation flow, which bypasses RLS anyway)
-- may change `role`.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.role() <> 'service_role' then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Force new employer rows to 'pending' regardless of what the client sends.
create or replace function public.force_pending_status()
returns trigger
language plpgsql
as $$
begin
  new.status := 'pending';
  new.reviewed_by := null;
  new.reviewed_at := null;
  return new;
end;
$$;

create trigger employers_force_pending
  before insert on public.employers
  for each row execute function public.force_pending_status();

create trigger job_postings_force_pending
  before insert on public.job_postings
  for each row execute function public.force_pending_status();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

alter table public.faculties enable row level security;
alter table public.profiles enable row level security;
alter table public.employers enable row level security;
alter table public.job_postings enable row level security;
alter table public.applications enable row level security;

-- ---- faculties ----
create policy "faculties are publicly readable"
  on public.faculties for select
  using (true);

create policy "admin manages faculties"
  on public.faculties for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---- profiles ----
create policy "user selects own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "admin selects all profiles"
  on public.profiles for select
  using (public.is_admin());

create policy "user updates own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Row creation happens exclusively via the handle_new_user trigger
-- (security definer, runs as table owner) — no direct INSERT policy for
-- regular users. The admin-creation flow uses the service-role key, which
-- bypasses RLS entirely.

-- ---- employers ----
create policy "employer selects own row"
  on public.employers for select
  using (user_id = auth.uid());

create policy "admin selects all employers"
  on public.employers for select
  using (public.is_admin());

create policy "admin updates employers"
  on public.employers for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "authenticated user registers own employer row"
  on public.employers for insert
  with check (user_id = auth.uid());

-- ---- job_postings ----
create policy "anyone signed in selects approved jobs"
  on public.job_postings for select
  using (auth.role() = 'authenticated' and status = 'approved');

create policy "employer selects own postings"
  on public.job_postings for select
  using (employer_id = public.approved_employer_id());

create policy "admin selects all postings"
  on public.job_postings for select
  using (public.is_admin());

create policy "admin updates postings"
  on public.job_postings for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "approved employer creates posting"
  on public.job_postings for insert
  with check (employer_id = public.approved_employer_id());

-- ---- applications ----
create policy "student selects own applications"
  on public.applications for select
  using (student_id = auth.uid());

create policy "student inserts own application"
  on public.applications for insert
  with check (student_id = auth.uid());

create policy "employer selects applications to own jobs"
  on public.applications for select
  using (
    exists (
      select 1 from public.job_postings jp
      where jp.id = job_posting_id
        and jp.employer_id = public.approved_employer_id()
    )
  );

create policy "admin selects all applications"
  on public.applications for select
  using (public.is_admin());

-- ============================================================================
-- STORAGE — `resumes` bucket (private)
-- Path convention: {student_id}/{application_id}.pdf
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "student manages own resume files"
  on storage.objects for all
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "employer reads applicant resume files"
  on storage.objects for select
  using (
    bucket_id = 'resumes'
    and exists (
      select 1
      from public.applications a
      join public.job_postings jp on jp.id = a.job_posting_id
      where a.id = nullif(split_part(storage.filename(name), '.', 1), '')::bigint
        and jp.employer_id = public.approved_employer_id()
    )
  );

create policy "admin reads all resume files"
  on storage.objects for select
  using (bucket_id = 'resumes' and public.is_admin());

-- ============================================================================
-- SEED DATA
-- ============================================================================

insert into public.faculties (name) values
  ('Faculty of Information Technology'),
  ('Faculty of Engineering'),
  ('Faculty of Business Administration'),
  ('Faculty of Pharmacy'),
  ('Faculty of Media & Communication Studies'),
  ('Faculty of Law'),
  ('Faculty of Arts & Social Sciences'),
  ('Faculty of Commerce'),
  ('Faculty of Sciences')
on conflict (name) do nothing;

-- No admin row is seeded here. Run `scripts/seed-admin.ts` once after this
-- migration is applied to create the muhammad.anas01@ucp.edu.pk admin
-- account with a password you choose — see README.md.
