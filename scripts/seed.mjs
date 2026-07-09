// Seed realistic demo data. Wipes all non-admin data first, then repopulates.
// Usage: node scripts/seed.mjs
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const p = resolve(process.cwd(), ".env.local");
  if (!existsSync(p)) return;
  for (const raw of readFileSync(p, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i === -1) continue;
    const k = line.slice(0, i).trim();
    const v = line.slice(i + 1).trim();
    if (!(k in process.env)) process.env[k] = v;
  }
}
loadEnv();

const PW = "TestPass123!";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureUser(email, full_name, role, tenantId) {
  const { data: existing } = await sb.auth.admin.listUsers();
  const found = existing?.users?.find((u) => u.email === email);
  let id;
  if (found) {
    id = found.id;
  } else {
    const { data: created, error } = await sb.auth.admin.createUser({
      email,
      password: PW,
      email_confirm: true,
      user_metadata: { full_name },
    });
    if (error) throw error;
    id = created.user.id;
  }
  await sb.from("profiles").upsert(
    { id, tenant_id: tenantId, role, full_name },
    { onConflict: "id" }
  );
  await sb.auth.admin.updateUserById(id, {
    app_metadata: { role, tenant_id: tenantId },
  });
  return id;
}

async function wipe(tenantId, adminId) {
  // Delete relational rows
  for (const t of [
    "attendance",
    "progress_entries",
    "payments",
    "messages",
    "documents",
    "enrollments",
    "parent_student_links",
    "sessions",
    "courses",
  ]) {
    await sb.from(t).delete().eq("tenant_id", tenantId);
  }
  // Delete non-admin profiles + auth users
  const { data: profiles } = await sb
    .from("profiles")
    .select("id")
    .eq("tenant_id", tenantId)
    .neq("id", adminId);
  const ids = (profiles ?? []).map((p) => p.id);
  for (const id of ids) await sb.from("profiles").delete().eq("id", id);
  const { data: users } = await sb.auth.admin.listUsers();
  for (const u of users?.users ?? []) {
    if (u.id !== adminId) await sb.auth.admin.deleteUser(u.id);
  }
}

async function main() {
  const { data: tenants } = await sb.from("tenants").select("id").limit(1);
  const tenantId = tenants[0].id;
  const { data: adminP } = await sb
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .limit(1);
  const adminId = adminP[0]?.id;
  if (!adminId) throw new Error("No admin found — run `npm run bootstrap` first.");

  await wipe(tenantId, adminId);
  console.log("Wiped non-admin data.");

  const prof1 = await ensureUser("prof.math@edusphere.app", "Mme Mathieu", "professeur", tenantId);
  const prof2 = await ensureUser("prof.phys@edusphere.app", "M. Petit", "professeur", tenantId);
  const par1 = await ensureUser("parent1@edusphere.app", "Mme Parent A", "parent", tenantId);
  const par2 = await ensureUser("parent2@edusphere.app", "M. Parent B", "parent", tenantId);
  const s1 = await ensureUser("student1@edusphere.app", "Alice Dupont", "etudiant", tenantId);
  const s2 = await ensureUser("student2@edusphere.app", "Bruno Martin", "etudiant", tenantId);
  const s3 = await ensureUser("student3@edusphere.app", "Chloé Bernard", "etudiant", tenantId);
  const s4 = await ensureUser("student4@edusphere.app", "David Moreau", "etudiant", tenantId);

  const { data: cMath } = await sb.from("courses").insert({ tenant_id: tenantId, professor_id: prof1, subject: "Mathématiques" }).select("id").single();
  const { data: cPhys } = await sb.from("courses").insert({ tenant_id: tenantId, professor_id: prof2, subject: "Physique" }).select("id").single();

  const enroll = (sid, cid) =>
    sb.from("enrollments").insert({ tenant_id: tenantId, course_id: cid, student_id: sid });
  await enroll(s1, cMath.id); await enroll(s2, cMath.id);
  await enroll(s3, cPhys.id); await enroll(s4, cPhys.id);
  await enroll(s1, cPhys.id);

  await sb.from("parent_student_links").insert([
    { tenant_id: tenantId, parent_id: par1, student_id: s1, validated_by: par1 },
    { tenant_id: tenantId, parent_id: par1, student_id: s2, validated_by: par1 },
    { tenant_id: tenantId, parent_id: par2, student_id: s3, validated_by: par2 },
    { tenant_id: tenantId, parent_id: par2, student_id: s4, validated_by: par2 },
  ]);

  const now = new Date();
  const mkSession = (cid, dayOffset, hour) => {
    const d = new Date(now);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, 0, 0, 0);
    const end = new Date(d);
    end.setHours(hour + 1.5);
    return { tenant_id: tenantId, course_id: cid, start_time: d.toISOString(), end_time: end.toISOString(), status: "planifiee" };
  };
  const sessions = [
    mkSession(cMath.id, -3, 9), mkSession(cMath.id, 1, 9), mkSession(cMath.id, 4, 9),
    mkSession(cPhys.id, -2, 11), mkSession(cPhys.id, 2, 11), mkSession(cPhys.id, 5, 11),
  ];
  const { data: sessRows } = await sb.from("sessions").insert(sessions).select("id, course_id");

  const courseStudents = {
    [cMath.id]: [s1, s2],
    [cPhys.id]: [s3, s4, s1],
  };
  const att = [];
  for (const s of sessRows) {
    for (const stu of courseStudents[s.course_id]) {
      att.push({
        tenant_id: tenantId,
        session_id: s.id,
        student_id: stu,
        present: Math.random() > 0.25,
        recorded_by: s.course_id === cMath.id ? prof1 : prof2,
      });
    }
  }
  await sb.from("attendance").insert(att);

  const prog = [];
  const courseOf = { [s1]: [cMath.id, cPhys.id], [s2]: [cMath.id], [s3]: [cPhys.id], [s4]: [cPhys.id] };
  for (const [stu, courses] of Object.entries(courseOf)) {
    for (const cid of courses) {
      prog.push({ tenant_id: tenantId, student_id: stu, course_id: cid, entry_type: "note", score: 12 + Math.floor(Math.random() * 7), max_score: 20, comment: "Bon travail", recorded_by: cid === cMath.id ? prof1 : prof2 });
      prog.push({ tenant_id: tenantId, student_id: stu, course_id: cid, entry_type: "devoir", score: 8 + Math.floor(Math.random() * 4), max_score: 10, comment: "Devoir rendu", recorded_by: cid === cMath.id ? prof1 : prof2 });
    }
  }
  await sb.from("progress_entries").insert(prog);

  const pay = [];
  for (const stu of [s1, s2, s3, s4]) {
    pay.push({ tenant_id: tenantId, student_id: stu, amount: 120, period: "Octobre 2026", status: Math.random() > 0.5 ? "paye" : "en_attente" });
    pay.push({ tenant_id: tenantId, student_id: stu, amount: 120, period: "Novembre 2026", status: "en_attente" });
  }
  await sb.from("payments").insert(pay);

  console.log("✅ Seed complete.");
  console.log("Demo password (all accounts):", PW);
  console.log("  prof.math@edusphere.app / prof.phys@edusphere.app  (professeur)");
  console.log("  parent1@edusphere.app / parent2@edusphere.app      (parent)");
  console.log("  student1@edusphere.app .. student4@edusphere.app   (etudiant)");
  console.log("  admin@edusphere.app                                (admin, your existing)");
}

main().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
