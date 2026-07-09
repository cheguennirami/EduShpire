// Reset the default admin's password (service role, no email needed).
// Usage: node scripts/reset-admin.mjs
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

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
const email = process.env.ADMIN_EMAIL ?? "admin@edusphere.app";
const password = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";

const sb = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: existing } = await sb.auth.admin.listUsers();
const user = existing?.users?.find((u) => u.email === email);
if (!user) {
  console.error("Admin user not found:", email);
  process.exit(1);
}
const { error } = await sb.auth.admin.updateUserById(user.id, { password });
if (error) {
  console.error("Reset failed:", error.message);
  process.exit(1);
}
console.log("✅ Password reset for", email, "->", password);
