// Debug: sign in as admin, then call /api/auth/register to surface the real error.
import { createClient } from "@supabase/supabase-js";

const url = "https://sxcqwzgqcetjcpefnsed.supabase.co";
const anon =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN4Y3F3emdxY2V0amNwZWZuc2VkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM2MDQ4NjUsImV4cCI6MjA5OTE4MDg2NX0.18KPv5244QARvjfwaZ-Ylx2o95YnSgIJ-x_32A9LsT0";

const sb = createClient(url, anon, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await sb.auth.signInWithPassword({
  email: "admin@edusphere.app",
  password: "ChangeMe123!",
});
if (error) {
  console.log("LOGIN ERROR:", error.message);
  process.exit(1);
}
const session = data.session;
const ref = "sxcqwzgqcetjcpefnsed";
const cookie =
  "sb-" + ref + "-auth-token=" + encodeURIComponent(JSON.stringify(session));

const testUser = {
  email: "test_" + Date.now() + "@edusphere.app",
  password: "TestPass123!",
  full_name: "Test User",
  phone: "",
  role: "etudiant",
};

try {
  const res = await fetch("http://localhost:3000/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(testUser),
  });
  const text = await res.text();
  console.log("STATUS:", res.status);
  console.log("BODY:", text);
} catch (e) {
  console.log("FETCH ERROR:", e.message);
}
