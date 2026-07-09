import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSessionUser, requireRole } from "@/lib/auth-helpers";
import {
  Card,
  StatCard,
  SectionTitle,
  EmptyState,
} from "@/components/ui";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/dashboard/PageHero";
import StudentCharts from "@/components/dashboard/StudentCharts";
import DocumentDropzone from "@/components/forms/DocumentDropzone";
import DocumentList from "@/components/forms/DocumentList";
import MessageComposer from "@/components/forms/MessageComposer";
import {
  GraduationCap,
  CalendarCheck,
  FileText,
  MessageSquare,
  Trophy,
} from "lucide-react";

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

  const notes = (progress ?? []).filter(
    (p) => p.entry_type === "note" && p.score != null && p.max_score
  );
  const avgScore = notes.length
    ? Math.round(
        (notes.reduce(
          (s, p) => s + (p.score as number) / (p.max_score as number),
          0
        ) /
          notes.length) *
          100
      )
    : 0;

  const homework = (progress ?? []).filter((p) => p.entry_type === "devoir");
  const completed = homework.filter(
    (h) => h.score != null && h.max_score && h.score >= h.max_score * 0.5
  ).length;
  const homeworkPct = homework.length
    ? Math.round((completed / homework.length) * 100)
    : 0;

  const subjectMap: Record<string, { sum: number; n: number }> = {};
  notes.forEach((p) => {
    const subj = (p.courses as unknown as { subject: string })?.subject ?? "—";
    subjectMap[subj] = subjectMap[subj] ?? { sum: 0, n: 0 };
    subjectMap[subj].sum += ((p.score as number) / (p.max_score as number)) * 100;
    subjectMap[subj].n += 1;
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
    const prof = (t.professor as unknown as { id: string; full_name: string }) ?? null;
    if (prof) teacherSet.set(prof.id, prof);
  });

  return (
    <div className="space-y-6">
      <Reveal>
        <PageHero
          title="Espace Étudiant"
          subtitle="Vos progrès en un coup d'œil"
          icon={<GraduationCap className="h-7 w-7" />}
          accent="brand"
        />
      </Reveal>

      <div id="overview" className="scroll-mt-24 grid gap-4 sm:grid-cols-3">
        <Reveal>
          <StatCard label="Taux de présence" value={`${Math.round(attendanceRate)}%`} icon={<CalendarCheck className="h-6 w-6" />} accent="green" />
        </Reveal>
        <Reveal delay={0.05}>
          <StatCard label="Score moyen" value={`${avgScore}%`} icon={<Trophy className="h-6 w-6" />} accent="brand" />
        </Reveal>
        <Reveal delay={0.1}>
          <StatCard label="Devoirs" value={`${homeworkPct}%`} icon={<GraduationCap className="h-6 w-6" />} accent="violet" />
        </Reveal>
      </div>

      <Reveal>
        <section id="progress" className="scroll-mt-24">
          <SectionTitle title="Tableau de bord" icon={<Trophy className="h-5 w-5" />} />
          <StudentCharts
            progress={progress ?? []}
            attendanceRate={attendanceRate}
            subjectAverages={subjectAverages}
          />
        </section>
      </Reveal>

      <div className="grid gap-4 md:grid-cols-2">
        <Reveal>
          <section id="docs" className="scroll-mt-24">
            <SectionTitle title="Documents" icon={<FileText className="h-5 w-5" />} />
            <div className="space-y-4">
              <DocumentDropzone role={user.role} />
              <DocumentList />
            </div>
          </section>
        </Reveal>
        <Reveal delay={0.05}>
          <section>
            <SectionTitle title="Messagerie" icon={<MessageSquare className="h-5 w-5" />} />
            <MessageComposer meId={user.id} recipients={[...teacherSet.values()]} />
          </section>
        </Reveal>
      </div>
    </div>
  );
}
