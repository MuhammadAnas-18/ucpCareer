# UCP CSO Job Portal

A job portal MVP for the University of Central Punjab's Career Services Office.

- **Frontend:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Backend:** Supabase (Postgres, Auth, Storage, RLS, Edge Functions)
- **AI orchestration:** n8n → Groq `llama-3.3-70b-versatile`
- **Deploy:** Vercel (Next.js) + Supabase (managed)

## Admin accounts — no magic links, no invites

Admin accounts are never created through public sign-up, magic links, or email invite
flows. There are exactly two ways an admin account comes into existence, and both set a
real password up front:

1. **`scripts/seed-admin.mjs`** — a one-off script (run once, using the service-role key)
   that creates the first admin account, `muhammad.anas01@ucp.edu.pk`, with a password you
   choose.
2. **`/admin/admins`** — once at least one admin exists, they can create more admins
   in-app: full name, email, password. The account is usable immediately.

Both paths call Supabase's `auth.admin.createUser()` with `email_confirm: true` and the
password supplied directly — there's nothing for the new admin to click or confirm.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment variables** — create `.env.local` (gitignored):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
   SUPABASE_SECRET_KEY=<secret key>   # server-only, never exposed to the client
   ```
   (Supabase's current dashboard calls these "publishable" and "secret" keys — same
   roles as the older "anon" and "service_role" keys, just renamed.)

3. **Supabase Auth setting (required)** — in the Supabase dashboard, go to
   **Authentication → Providers → Email** and turn **off** "Confirm email". Email
   verification is out of scope for this MVP (see `TODO.md`), and student/employer
   sign-up needs an active session immediately after `auth.signUp()` — with email
   confirmation on, Supabase withholds the session until the (unimplemented) confirmation
   step completes.

4. **Push the schema**
   ```bash
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push
   ```
   This creates all tables, RLS policies, triggers, the `resumes` storage bucket and its
   policies, and seeds the faculties list.

5. **Create the first admin**
   ```bash
   node scripts/seed-admin.mjs --email muhammad.anas01@ucp.edu.pk --password '<choose a password>' --name "Muhammad Anas"
   ```
   Sign in at `/login` with that password. From there, use `/admin/admins` to create any
   further admin accounts.

6. **Deploy the Edge Functions and set their secrets**
   ```bash
   supabase functions deploy score-resume
   supabase functions deploy chat-proxy
   supabase secrets set N8N_ATS_WEBHOOK_URL=<url> N8N_CHAT_WEBHOOK_URL=<url>
   ```

7. **Run the app**
   ```bash
   npm run dev
   ```

## n8n workflows

Two workflows, both calling Groq's `llama-3.3-70b-versatile` at
`https://api.groq.com/openai/v1/chat/completions` with `Authorization: Bearer <GROQ_API_KEY>`:

- **`POST /ats-score`** — `Webhook (multipart)` → `Extract from File` (PDF → text) →
  `HTTP Request` to Groq (temperature 0, `response_format: json_object`) → `Set` parses
  the JSON → `Respond to Webhook`.
- **`POST /jobs-chat`** — `Webhook` (JSON `{message, session_id, jobs_text}`) →
  `HTTP Request` to Groq (temperature 0.3) → `Set` extracts `reply` → `Respond to
  Webhook`.

The chatbot workflow never calls back into Supabase — `chat-proxy` assembles `jobs_text`
server-side and passes it in, scoped to approved + currently-open postings.

## Data model & security notes

- Every table has RLS enabled; see `supabase/migrations/00000000000000_init.sql` for the
  full set of policies.
- **Role escalation is blocked at the database level**, not just by RLS shape: a
  `before update` trigger on `profiles` (`prevent_role_escalation`) rejects any `role`
  change unless the request comes in on the service-role key. Without this, "user
  updates own row" would otherwise let a student flip their own role to `admin`.
- New `auth.users` rows get a `profiles` row via the `handle_new_user` trigger, which
  clamps the role from sign-up metadata to `student`/`employer` only — `role: 'admin'` in
  sign-up metadata is silently downgraded to `student`. Admin promotion always happens as
  a separate, explicit service-role `UPDATE` after the account is created.
- Resumes live in the private `resumes` bucket, path `{student_id}/{application_id}.pdf`.
  Employers can only read resumes for applications to their own approved jobs; admins can
  read all; students can only read/write their own folder.

## Project structure

- `app/` — Next.js App Router pages, grouped by role (`(student)`, `employer/`, `admin/`)
- `app/actions/` — Server Actions (auth, jobs, applications, admin)
- `lib/supabase/` — `client.ts` (browser), `server.ts` (RLS-scoped server client),
  `service.ts` (service-role client — server-only, privileged)
- `supabase/migrations/` — the single init migration (schema + RLS + triggers + seed data)
- `supabase/functions/` — `score-resume` and `chat-proxy` Edge Functions
- `scripts/seed-admin.mjs` — one-off initial admin creation script
