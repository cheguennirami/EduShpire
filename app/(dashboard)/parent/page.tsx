import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSessionUser, requireRole } from "@/lib/auth-helpers";
import ParentChildrenView from "@/components/dashboard/ParentChildrenView";

export default async function ParentPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!requireRole(user, "parent")) redirect(`/${user.role}`);

  const sb = createServerSupabase();

  const { data: links } = await sb
    .from("parent_student_links")
    .select("student_id")
    .eq("parent_id", user.id)
    .not("validated_by", "is", null);

  const childIds = (links ?? []).map((l) => l.student_id);
  const safeIds = childIds.length ? childIds : ["__none__"];

  const { data: profiles } = await sb
    .from("profiles")
    .select("id, full_name")
    .in("id", safeIds);

  const names: Record<string, string> = {};
  (profiles ?? []).forEach((p) => (names[p.id] = p.full_name));

  const childrenData = await Promise.all(
    (profiles ?? []).map(async (child) => {
      const [{ data: progress }, { data: attendance }, { data: payments }] =
        await Promise.all([
          sb
            .from("progress_entries")
            .select("*, courses(subject)")
            .eq("student_id", child.id),
          sb.from("attendance").select("present").eq("student_id", child.id),
          sb
            .from("payments")
            .select("id, amount, period, status")
            .eq("student_id", child.id),
        ]);

      const total = attendance?.length ?? 0;
      const present = attendance?.filter((a) => a.present).length ?? 0;
      const rate = total ? (present / total) * 100 : 0;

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

      return {
        id: child.id,
        full_name: child.full_name,
        progress: progress ?? [],
        attendanceRate: rate,
        subjectAverages,
        payments: payments ?? [],
      };
    })
  );

  // Teachers of the children's courses (for messaging)
  const { data: teachers } = await sb
    .from("enrollments")
    .select(
      "courses(professor:profiles!courses_professor_id_fkey(id, full_name))"
    )
    .in("student_id", safeIds);

  const teacherSet = new Map<string, { id: string; full_name: string }>();
  (teachers ?? []).forEach((t) => {
    const prof = (t.courses as unknown as {
      professor: { id: string; full_name: string };
    })?.professor;
    if (prof) teacherSet.set(prof.id, prof);
  });

  return (
    <ParentChildrenView
      meId={user.id}
      children={childrenData}
      teachers={[...teacherSet.values()]}
      studentIds={childIds}
      names={names}
    />
  );
}
