// Bootstrap a default tenant + admin account.
// Run AFTER applying supabase/schema.sql in the Supabase SQL Editor:
//   node scripts/bootstrap-admin.mjs
//
// Reads configuration from .env.local (URL, service role key, admin creds).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

// --- Minimal .env.local loader (no dotenv dependency) ---
function loadEnv() {
  const p = resolve(process.cwd(), ".env.local");
  if (!existsSync(p)) return;
  for (const raw of readFileSync(p, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.ADMIN_EMAIL ?? "admin@edusphere.app";
const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
const adminName = process.env.ADMIN_FULL_NAME ?? "Admin EduSphere";
const tenantName = process.env.TENANT_NAME ?? "EduSphere Demo";

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const sb = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  // 1. Tenant
  let { data: tenants } = await sb
    .from("tenants")
    .select("id")
    .limit(1);
  let tenantId;
  if (tenants && tenants.length) {
    tenantId = tenants[0].id;
    console.log("Using existing tenant:", tenantId);
  } else {
    const { data: t, error } = await sb
      .from("tenants")
      .insert({ name: tenantName })
      .select("id")
      .single();
    if (error) throw error;
    tenantId = t.id;
    console.log("Created tenant:", tenantId);
  }

  // 2. Admin auth user (idempotent)
  const { data: existing } = await sb.auth.admin.listUsers();
  const found = existing?.users?.find((u) => u.email === adminEmail);

  let userId;
  if (found) {
    userId = found.id;
    console.log("Admin auth user already exists:", userId);
  } else {
    const { data: created, error } = await sb.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { full_name: adminName },
    });
    if (error) throw error;
    userId = created.user.id;
    console.log("Created admin auth user:", userId);
  }

  // 3. Profile row (upsert to be idempotent)
  const { error: profErr } = await sb.from("profiles").upsert(
    {
      id: userId,
      tenant_id: tenantId,
      role: "admin",
      full_name: adminName,
    },
    { onConflict: "id" }
  );
  if (profErr) throw profErr;

  // 4. app_metadata (server-controlled role + tenant)
  const { error: metaErr } = await sb.auth.admin.updateUserById(userId, {
    app_metadata: { role: "admin", tenant_id: tenantId },
  });
  if (metaErr) throw metaErr;

  console.log("\n✅ Default admin ready:");
  console.log("   email:", adminEmail);
  console.log("   tenant:", tenantId);
  console.log("   role:  admin (set in app_metadata)");
  console.log("\nLogin at /login after starting the app (npm run dev).");
}

main().catch((e) => {
  console.error("Bootstrap failed:", e.message);
  process.exit(1);
});
