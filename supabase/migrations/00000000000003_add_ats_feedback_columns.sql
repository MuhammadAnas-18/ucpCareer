-- Applications only ever stored ats_score, which nothing ever wrote to —
-- "Check my resume" was a standalone, ephemeral check, never tied back to
-- the application. Add columns for the full ATS result and let the apply
-- flow write them once.

alter table public.applications
  add column matched_keywords text[],
  add column missing_keywords text[],
  add column ats_suggestions text[];

-- Previously this trigger locked ats_score against ANY non-service-role
-- update, which would have blocked the apply flow itself (running as the
-- student) from writing the score it just computed. Relax it to: these
-- fields may be set exactly once (while still null); once set, only the
-- service-role key can change them. student_id/job_posting_id/applied_at
-- stay locked unconditionally, as before.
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
    new.applied_at := old.applied_at;

    if old.ats_score is not null then
      new.ats_score := old.ats_score;
      new.matched_keywords := old.matched_keywords;
      new.missing_keywords := old.missing_keywords;
      new.ats_suggestions := old.ats_suggestions;
    end if;
  end if;
  return new;
end;
$$;
