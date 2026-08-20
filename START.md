# UCP CSO Job Portal — Build Brief for Claude Code

Paste this file (or point Claude Code at it) as the first message in a fresh VS Code session inside this directory.

---

## Role for Claude Code

You are building a job portal MVP for the University of Central Punjab's Career Services Office. Follow this brief. Ask before running anything with side effects (installs, deletes, `supabase db push`), and don't touch external services on the user's behalf without explicit go-ahead.

## Stack (fixed — do not re-litigate)

- **Frontend:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Backend:** Supabase — Postgres, Auth, Storage, Row Level Security, Edge Functions (Deno)
- **AI orchestration:** n8n (workflows call Groq's `llama-3.3-70b-versatile`)
- **Deploy targets:** Vercel (Next.js), Supabase (managed)
- **Secrets:** n8n webhook URLs and any API keys live in Supabase Edge Function secrets — never in client code

## Step 0 — Clean slate

There is a leftover Laravel scaffold in this directory from a prior attempt. Delete it before scaffolding Next.js:

```bash
find . -mindepth 1 -not -name 'START.md' -not -path './START.md' -exec rm -rf {} + 2>/dev/null || true
ls -la
```

Confirm only `START.md` remains, then move on.

## Roles

| Role     | Sign-up                                                       | Approval? | Can do                                                                        |
|----------|---------------------------------------------------------------|-----------|-------------------------------------------------------------------------------|
| student  | Public form, restricted to `@ucp.edu.pk`                      | Auto      | Browse approved+active jobs, filter by faculty/type, ATS check, apply, chat   |
| employer | Public form (company, contact, website, work email)           | **Admin** | Post jobs (each posting also needs admin approval); see own applicants        |
| admin    | **Not** sign-up-able — seed one row in SQL migration          | —         | Approve/reject employers and job postings; see everything                     |

Admin seed email: `muhammad.anas01@ucp.edu.pk`. Create this row in the SQL migration; the account signs in via Supabase Auth with a password the user sets on first login (magic link or admin-set password — pick the simpler one and note it in the README).

## Data model (Supabase Postgres)

Use snake_case, `uuid` PKs where possible, `timestamptz` for time columns. Enable RLS on every table.

- **`profiles`** — `id uuid pk references auth.users(id) on delete cascade, role text check (role in ('student','employer','admin')), full_name text, faculty_id bigint null references faculties(id), created_at timestamptz default now()`
- **`faculties`** — `id bigserial pk, name text unique not null`
- **`employers`** — `id bigserial pk, user_id uuid references profiles(id) on delete cascade, company_name text, website text, contact_person text, contact_phone text, status text check (status in ('pending','approved','rejected')) default 'pending', reviewed_by uuid null references profiles(id), reviewed_at timestamptz null, created_at timestamptz default now()`
- **`job_postings`** — `id bigserial pk, employer_id bigint references employers(id) on delete cascade, title, description, eligibility_criteria, job_type text check (job_type in ('job','internship')), location, faculty_id bigint references faculties(id), start_date date, end_date date, status text check (status in ('pending','approved','rejected')) default 'pending', reviewed_by uuid null, reviewed_at timestamptz null, created_at timestamptz default now()`
  - `end_date` doubles as the application deadline
  - Visible to students only when `status='approved'` AND `current_date between start_date and end_date`
- **`applications`** — `id bigserial pk, student_id uuid references profiles(id) on delete cascade, job_posting_id bigint references job_postings(id) on delete cascade, resume_path text not null, ats_score smallint null, applied_at timestamptz default now(), unique(student_id, job_posting_id)`
- **Storage bucket `resumes`** — private, path convention `{student_id}/{application_id}.pdf`

## Row Level Security policies (sketch — Claude Code should implement all of these)

- `profiles`: user selects/updates own row; admin selects all.
- `faculties`: public select; admin write.
- `employers`: user selects own row; admin selects/updates all; insert allowed only for the authenticated user with `user_id = auth.uid()` and `status='pending'` (a `before insert` trigger forces status to `'pending'`).
- `job_postings`:
  - Public (any signed-in user) can select rows where `status='approved'`.
  - Employers can select rows where `employer_id` is their own approved employer id (any status).
  - Employer insert: only if their employer row is `status='approved'`; a trigger forces new rows to `status='pending'`.
  - Admin: select/update all.
- `applications`:
  - Students insert with `student_id = auth.uid()`; select own.
  - Employers select applications for jobs owned by their approved employer id.
  - Admin selects all.
- Storage bucket `resumes` — mirror the applications policies: student uploads/reads own folder; employer reads objects belonging to their jobs; admin reads all.

## Edge Functions (Supabase, Deno)

Two functions, both auth-required (verify the caller's JWT), both act as proxies so n8n webhook URLs never reach the browser:

1. **`score-resume`** — input: `{ job_posting_id, resume_file (multipart) }`. Verify caller is a student. Load the JD from `job_postings`. Forward the file + `job_title` + `job_description` as multipart to `Deno.env.get('N8N_ATS_WEBHOOK_URL')`. Return the JSON `{ ats_score, matched_keywords, missing_keywords, suggestions }` verbatim.

2. **`chat-proxy`** — input: `{ message }`. Verify caller is a student. Load approved+active jobs (optionally scoped to the student's faculty). Build a compact `jobs_text` block. POST to `Deno.env.get('N8N_CHAT_WEBHOOK_URL')` as `{ message, session_id: 'user-<uid>', jobs_text }`. Return `{ reply }`.

Store `N8N_ATS_WEBHOOK_URL`, `N8N_CHAT_WEBHOOK_URL`, and any other secrets in Edge Function env — never `.env.local`.

## n8n workflows

**Workflow 1 — ATS scorer** (`POST /ats-score`)
`Webhook (multipart)` → `Extract from File (PDF → text)` → `HTTP Request` to `https://api.groq.com/openai/v1/chat/completions` with header `Authorization: Bearer <GROQ_API_KEY>`, body:

```json
{
  "model": "llama-3.3-70b-versatile",
  "temperature": 0,
  "response_format": { "type": "json_object" },
  "messages": [
    { "role": "system", "content": "You are an ATS resume analyzer. Compare the resume to the JD and return ONLY valid JSON: {\"ats_score\": <0-100 int>, \"matched_keywords\": [...], \"missing_keywords\": [...], \"suggestions\": [3-5 short actionable items]}. Score based on skills, experience, and keyword alignment. Be honest and specific." },
    { "role": "user", "content": "Job title: {{ $json.job_title }}\n\nJob description:\n{{ $json.job_description }}\n\nResume:\n{{ $('Extract from File').item.json.text }}" }
  ]
}
```

→ `Set` node parses `JSON.parse($json.choices[0].message.content)` → `Respond to Webhook`.

**Workflow 2 — Jobs chatbot** (`POST /jobs-chat`)
`Webhook` (JSON: `{message, session_id, jobs_text}`) → `HTTP Request` to same Groq endpoint (`temperature: 0.3`), system prompt: *"You are the UCP CSO virtual assistant. Answer only using the job listings below. If not covered, say so and suggest emailing the CSO. Available jobs:\n{{ $json.jobs_text }}"* → `Set` extracts `choices[0].message.content` into `reply` → `Respond to Webhook` returns `{reply}`.

The chatbot workflow does **not** call back into Supabase — the `chat-proxy` edge function assembles `jobs_text` server-side and passes it in.

## Pages (Next.js App Router)

Public:
- `/` — landing, hero, CTAs
- `/login`, `/signup/student`, `/signup/employer`

Student (auth + role=student):
- `/jobs` — list, filter by faculty and type, keyword search
- `/jobs/[id]` — details + "Check my resume" modal + Apply
- Chat widget mounted in the student layout only

Employer (auth + role=employer):
- `/employer` — dashboard: employer approval banner (pending/approved/rejected), my postings with status pills
- `/employer/jobs/new` — new posting (inserted with status=pending)
- `/employer/jobs/[id]` — see applicants, download resumes, view ATS scores

Admin (auth + role=admin):
- `/admin` — counts of pending items
- `/admin/employers` — approve/reject employer accounts
- `/admin/jobs` — approve/reject job postings, deactivate
- `/admin/applications` — filter by job

## Faculty seed list

Faculty of Information Technology · Faculty of Engineering · Faculty of Business Administration · Faculty of Pharmacy · Faculty of Media & Communication Studies · Faculty of Law · Faculty of Arts & Social Sciences · Faculty of Commerce · Faculty of Sciences

Replace with the user's authoritative list if provided.

## Build order (do these in sequence; commit after each)

1. **Clean the directory** (see Step 0). Then `npx create-next-app@latest .` → TypeScript ✅, App Router ✅, Tailwind ✅, ESLint ✅, no `src/` (pick what fits, keep defaults sane).
2. Install: `npm i @supabase/supabase-js @supabase/ssr zod`.
3. Set up `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Add `.env.local` to `.gitignore` (already there in create-next-app defaults, verify).
4. Create Supabase client helpers: `lib/supabase/server.ts` (server components + route handlers) and `lib/supabase/client.ts` (client components), both using `@supabase/ssr` cookie helpers.
5. Write one big SQL migration (`supabase/migrations/00000000000000_init.sql`) containing: enums (as text checks), tables, RLS enables, RLS policies, triggers that force status to `'pending'` on insert, seed data (faculties + admin profile row for `muhammad.anas01@ucp.edu.pk` — inserting into `profiles` after the user creates the auth account, or use a SQL function that runs on first sign-in).
6. `supabase login` + `supabase link --project-ref <your-ref>` + `supabase db push`.
7. Landing page + login + student signup (with `@ucp.edu.pk` client + server validation) + employer signup.
8. Student flow: `/jobs`, `/jobs/[id]`, ATS modal (calls `score-resume` edge function), Apply (uploads resume to Storage, inserts application).
9. Employer flow: dashboard, new job form (inserts pending), applicants page.
10. Admin flow: employer queue, job queue, all applications.
11. Chat widget + `chat-proxy` edge function.
12. n8n workflows; put webhook URLs into Edge Function secrets (`supabase secrets set N8N_ATS_WEBHOOK_URL=...` etc.).

## Secrets to collect from the user

Ask for these before you need them; don't invent placeholder values:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` — for server-only usage (route handlers, seeds). Never expose to client.
- `GROQ_API_KEY` — used inside n8n's HTTP node auth header
- `N8N_ATS_WEBHOOK_URL`, `N8N_CHAT_WEBHOOK_URL` — set after the n8n workflows are live, stored as Supabase Edge Function secrets

## Verification checklist (walk this end-to-end before calling it done)

- [ ] `foo@gmail.com` rejected at student signup; `student@ucp.edu.pk` accepted
- [ ] Employer signs up → sees pending banner → cannot access `/employer/jobs/new`
- [ ] Admin approves employer → employer can now post; new job appears in admin job queue
- [ ] Admin approves job → job appears in `/jobs` for students; faculty filter works
- [ ] Student runs ATS check → response renders with score + keywords + suggestions
- [ ] Student applies → row exists in `applications`, resume in Storage under `{student_id}/`
- [ ] Employer sees applicants for own jobs only; RLS blocks other employers' data (test by logging in as a second employer)
- [ ] Chat widget answers "what internships are open in the Faculty of IT?" using only current approved+active data
- [ ] Admin cannot be created via public signup
- [ ] Direct `curl` to `/api/…` or Supabase without a JWT returns 401/403 for private data

## Out of scope for this MVP

Email verification, application-status notifications, employer analytics, resume version history, vector search for the chatbot. Note these in a `TODO.md` at the repo root.

---

**Start with Step 0.** Then confirm the directory is clean before running `create-next-app`.