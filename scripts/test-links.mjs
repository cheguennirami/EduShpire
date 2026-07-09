import { createClient } from "@supabase/supabase-js";

const url = "https://sxcqwzgqcetjcpefnsed.supabase.co";
const anon =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN4Y3F3emdxY2V0amNwZWZuc2VkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM2MDQ4NjUsImV4cCI6MjA5OTE4MDg2NX0.18KPv5244QARvjfwaZ-Ylx2o95YnSgIJ-x_32A9LsT0";
const svc =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN4Y3F3emdxY2V0amNwZWZuc2VkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzYwNDg2NSwiZXhwIjoyMDk5MTgwODY1fQ.S6jKsIt8Gq7_82aqhNivEOHwCrjAj5EOxfCaBOJSTdo";

const sb = createClient(url, anon, { auth: { autoRefreshToken: false, persistSession: false } });
const admin = createClient(url, svc, { auth: { autoRefreshToken: false, persistSession: false } });

const { data, error } = await sb.auth.signInWithPassword({ email: "admin@edusphere.app", password: "ChangeMe123!" });
if (error) { console.log("LOGIN ERR", error.message); process.exit(1); }
const cookie = "sb-sxcqwzgqcetjcpefnsed-auth-token=" + encodeURIComponent(JSON.stringify(data.session));

// Get parent1 + s3 ids
const { data: p1 } = await admin.from("profiles").select("id").eq("full_name", "Mme Parent A").single();
const { data: s3 } = await admin.from("profiles").select("id").eq("full_name", "Chloé Bernard").single();

const res = await fetch("http://localhost:3000/api/admin/links", {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie },
  body: JSON.stringify({ parent_id: p1.id, student_id: s3.id }),
});
console.log("POST /api/admin/links ->", res.status, await res.text());
