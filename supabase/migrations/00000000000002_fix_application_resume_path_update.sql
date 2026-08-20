-- Fix: there was no RLS UPDATE policy for students on `applications` at
-- all. applyAction's flow is insert (resume_path='pending') -> upload file
-- -> update resume_path to the real path — but with no matching UPDATE
-- policy, Postgres RLS silently filters the row out of the update (0 rows
-- affected, no error), so the application permanently stuck at
-- resume_path='pending' while the student still saw a false "Application
-- submitted!" success message. The uploaded file itself was fine; only the
-- pointer to it never got saved.
--
-- Add the policy, but lock down *which* columns a student can change via
-- a trigger — otherwise a student could PATCH their own row directly
-- through the REST API and set an arbitrary ats_score, or reassign
-- job_posting_id/student_id. Only the service-role key (a future
-- server-side ATS-scoring path, not a broad student policy) may change
-- those fields.

create policy "student updates own application"
  on public.applications for update
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create or replace function public.restrict_application_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() <> 'service_role' then
    new.student_id := old.student_id;
    new.job_posting_id := old.job_posting_id;
    new.ats_score := old.ats_score;
    new.applied_at := old.applied_at;
  end if;
  return new;
end;
$$;

create trigger applications_restrict_self_update
  before update on public.applications
  for each row execute function public.restrict_application_self_update();
