#!/usr/bin/env node
// One-off script: creates the initial UCP CSO admin account.
//
// No magic link, no invite email — the auth user is created directly with
// the password you provide, and email_confirm is set true immediately.
//
// Run after `supabase db push`:
//   node scripts/seed-admin.mjs --email muhammad.anas01@ucp.edu.pk --password '<choose one>' --name "Muhammad Anas"
//
// Reads NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY from .env.local
// (or the environment, which takes precedence).

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const path = new URL("../.env.local", import.meta.url);
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const key = match[1];
    let value = (match[2] ?? "").trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

function parseArgs() {
  const args = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      args[argv[i].slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

loadEnvLocal();
const args = parseArgs();

const email = args.email ?? process.env.ADMIN_EMAIL;
const password = args.password ?? process.env.ADMIN_PASSWORD;
const fullName = args.name ?? process.env.ADMIN_FULL_NAME ?? "Admin";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (checked .env.local and the environment)."
  );
  process.exit(1);
}
if (!email || !password) {
  console.error(
    'Usage: node scripts/seed-admin.mjs --email <email> --password <password> [--name "Full Name"]'
  );
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: created, error: createError } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName },
});

if (createError) {
  console.error("Failed to create auth user:", createError.message);
  process.exit(1);
}

const userId = created.user.id;

// The handle_new_user trigger already inserted a profile row (clamped to
// role 'student'). Promote it — this UPDATE is only permitted because we're
// using the service-role key (see prevent_role_escalation in the migration).
const { error: updateError } = await supabase
  .from("profiles")
  .update({ role: "admin", full_name: fullName })
  .eq("id", userId);

if (updateError) {
  console.error("Auth user created, but failed to promote to admin:", updateError.message);
  console.error(`Fix manually in the SQL editor: update public.profiles set role = 'admin' where id = '${userId}';`);
  process.exit(1);
}

console.log(`Admin account created: ${email} (id ${userId}).`);
console.log("Sign in at /login with the password you just set.");
