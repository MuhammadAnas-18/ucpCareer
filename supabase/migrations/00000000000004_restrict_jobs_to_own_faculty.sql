-- A student browsing other faculties' jobs was only ever an app-level
-- default (query filtering in the /jobs page), not an actual restriction —
-- the RLS policy ("anyone signed in selects approved jobs") let any
-- authenticated user SELECT any approved posting regardless of faculty,
-- reachable directly via the REST API or a guessed job id, bypassing the
-- app's UI entirely. Enforce this at the database layer instead: a student
-- may only see approved postings in their own faculty, or postings open to
-- all faculties (faculty_id is null).
--
-- This closes every surface at once, because they all query job_postings
-- (or applications, below) under the student's own JWT and RLS applies
-- regardless of which code path asks: the jobs list, the job detail page,
-- the chat-proxy Edge Function's jobs_text, and the score-resume Edge
-- Function's JD lookup.
--
-- Employers and admins are unaffected — they see rows through their own
-- separate policies (approved_employer_id(), is_admin()), and RLS policies
-- are OR'd together, so tightening this one doesn't take anything away
-- from those.

drop policy "anyone signed in selects approved jobs" on public.job_postings;

create policy "student selects approved jobs in own faculty or open to all"
  on public.job_postings for select
  using (
    status = 'approved'
    and (
      faculty_id is null
      or faculty_id = (select faculty_id from public.profiles where id = auth.uid())
    )
  );

-- Without this, a student could still successfully INSERT an application
-- referencing a job_posting_id outside their faculty even though they
-- can't SELECT it: the foreign key constraint only checks the row exists,
-- not whether the current role can see it under RLS, so a guessed/
-- sequential id would otherwise still work.
drop policy "student inserts own application" on public.applications;

create policy "student inserts own application for an eligible job"
  on public.applications for insert
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.job_postings jp
      where jp.id = job_posting_id
        and jp.status = 'approved'
        and (
          jp.faculty_id is null
          or jp.faculty_id = (select faculty_id from public.profiles where id = auth.uid())
        )
    )
  );
