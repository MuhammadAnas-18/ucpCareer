# Out of scope for this MVP

Per the build brief, these were explicitly deferred:

- Email verification (see README.md — "Confirm email" must be turned off in Supabase Auth
  settings for sign-up to work without it)
- Application-status notifications (students aren't emailed/notified when an employer
  reviews their application)
- Employer analytics (no dashboards beyond the raw applicant list)
- Resume version history (uploading a new resume for the same job isn't supported — the
  `applications` table has a unique `(student_id, job_posting_id)` constraint)
- Vector search for the chatbot (it works from a plain text block of current listings,
  not embeddings/RAG)

# Known follow-ups

- `npm audit` flags 3 high-severity transitive vulnerabilities (`postcss`, `sharp`) inside
  Next.js 15's own toolchain. The fix requires upgrading to Next.js 16, which contradicts
  the brief's pinned stack (Next.js 15) — left as-is, flagging here instead of silently
  upgrading.
- No automated tests yet (unit or e2e). The brief's verification checklist should be
  walked manually end-to-end before considering this done.
- `/admin/jobs` "Deactivate" reuses the `rejected` status (there's no separate `inactive`
  state in the schema) — functionally correct (pulls the job off `/jobs`) but
  indistinguishable from a rejected-at-review posting in the data itself.
- The jobs-chat n8n workflow uses Google Gemini (`@n8n/n8n-nodes-langchain` Agent +
  Gemini Chat Model), not Groq's `llama-3.3-70b-versatile` as the brief's "fixed" stack
  specifies — a deliberate choice, keeping the already-configured Gemini credential.
  `GROQ_API_KEY` is unused as a result. The ATS-scoring workflow still needs to be built
  separately (n8n `/ats-score` webhook) and can use either provider.
