import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSessionUser, requireRole } from "@/lib/auth-helpers";
import { Card } from "@/components/ui";
import StudentCharts from "@/components/dashboard/StudentCharts";
import DocumentDropzone from "@/components/forms/DocumentDropzone";
import DocumentList from "@/components/forms/DocumentList";
import MessageComposer from "@/components/forms/MessageComposer";

export default async function EtudiantPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!requireRole(user, "etudiant")) redirect(`/${user.role}`);

  const sb = createServerSupabase();

  const [{ data: progress }, { data: attendance }, { data: enroll }] =
    await Promise.all([
      sb
        .from("progress_entries")
        .select("*, courses(subject)")
        .eq("student_id", user.id),
      sb.from("attendance").select("present").eq("student_id", user.id),
      sb.from("enrollments").select("course_id").eq("student_id", user.id),
    ]);

  const total = attendance?.length ?? 0;
  const present = attendance?.filter((a) => a.present).length ?? 0;
  const attendanceRate = total ? (present / total) * 100 : 0;

  const subjectMap: Record<string, { sum: number; n: number }> = {};
  (progress ?? []).forEach((p) => {
    if (p.score != null && p.max_score) {
      const subj = (p.courses as { subject: string })?.subject ?? "—";
      subjectMap[subj] = subjectMap[subj] ?? { sum: 0, n: 0 };
      subjectMap[subj].sum += (p.score / p.max_score) * 100;
      subjectMap[subj].n += 1;
    }
  });
  const subjectAverages = Object.entries(subjectMap).map(
    ([subject, v]) => ({ subject, average: Math.round(v.sum / v.n) })
  );

  const courseIds = (enroll ?? []).map((e) => e.course_id);
  const { data: teachers } = await sb
    .from("courses")
    .select("professor:profiles!courses_professor_id_fkey(id, full_name)")
    .in("id", courseIds.length ? courseIds : ["__none__"]);

  const teacherSet = new Map<string, { id: string; full_name: string }>();
  (teachers ?? []).forEach((t) => {
    const prof = (t.professor as unknown as {
      id: string;
      full_name: string;
    }) ?? null;
    if (prof) teacherSet.set(prof.id, prof);
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Espace Étudiant</h1>

      <StudentCharts
        progress={progress ?? []}
        attendanceRate={attendanceRate}
        subjectAverages={subjectAverages}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <DocumentDropzone role={user.role} />
        <DocumentList />
      </div>

      <MessageComposer meId={user.id} recipients={[...teacherSet.values()]} />
    </div>
  );
}
