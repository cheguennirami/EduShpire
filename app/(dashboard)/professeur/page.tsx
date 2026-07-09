import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSessionUser, requireRole } from "@/lib/auth-helpers";
import {
  Card,
  Badge,
  StatCard,
  SectionTitle,
  EmptyState,
} from "@/components/ui";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/dashboard/PageHero";
import ProgressForm from "@/components/forms/ProgressForm";
import PaymentForm from "@/components/forms/PaymentForm";
import PaymentList from "@/components/forms/PaymentList";
import DocumentDropzone from "@/components/forms/DocumentDropzone";
import SessionRoll from "@/components/forms/SessionRoll";
import MessageComposer from "@/components/forms/MessageComposer";
import {
  CalendarDays,
  Users,
  Wallet,
  BarChart3,
  FileText,
  MessageSquare,
} from "lucide-react";

export default async function ProfesseurPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!requireRole(user, "professeur")) redirect(`/${user.role}`);

  const sb = createServerSupabase();

  const { data: courses } = await sb
    .from("courses")
    .select("id, subject")
    .eq("professor_id", user.id);
  const courseIds = (courses ?? []).map((c) => c.id);

  const { data: sessions } = await sb
    .from("sessions")
    .select(
      "id, start_time, course_id, courses(subject), enrollments(student:profiles!enrollments_student_id_fkey(id, full_name))"
    )
    .in("course_id", courseIds.length ? courseIds : ["__none__"]);

  const rollSessions = (sessions ?? []).map((s) => ({
    id: s.id,
    start_time: s.start_time,
    subject: (s.courses as unknown as { subject: string })?.subject ?? "",
    students: ((s.enrollments as unknown[]) ?? []).map(
      (e) => (e as { student: { id: string; full_name: string } }).student
    ),
  }));

  const { data: enrollRows } = await sb
    .from("enrollments")
    .select("student_id")
    .in("course_id", courseIds.length ? courseIds : ["__none__"]);
  const studentIds = [...new Set((enrollRows ?? []).map((e) => e.student_id))];

  const { data: payments } = await sb
    .from("payments")
    .select("id, amount, period, status, student:profiles!payments_student_id_fkey(full_name)")
    .in("student_id", studentIds.length ? studentIds : ["__none__"]);

  const studentsForSelect = await sb
    .from("profiles")
    .select("id, full_name")
    .in("id", studentIds.length ? studentIds : ["__none__"]);

  const { data: parents } = await sb
    .from("parent_student_links")
    .select("parent:profiles!parent_student_links_parent_id_fkey(id, full_name)")
    .in("student_id", studentIds.length ? studentIds : ["__none__"])
    .not("validated_by", "is", null);

  const recipients = [
    ...(studentsForSelect.data ?? []).map((s) => ({ id: s.id, full_name: s.full_name })),
    ...((parents ?? []).map(
      (p) => p.parent as unknown as { id: string; full_name: string }
    ) ?? []),
  ];

  const dueCount = (payments ?? []).filter((p) => p.status !== "paye").length;

  return (
    <div className="space-y-6">
      <Reveal>
        <PageHero
          title="Espace Professeur"
          subtitle="Présences, progrès, paiements et messagerie"
          icon={<BarChart3 className="h-7 w-7" />}
          accent="violet"
        />
      </Reveal>

      <div id="overview" className="scroll-mt-24 grid gap-4 sm:grid-cols-3">
        <Reveal>
          <StatCard label="Séances" value={sessions?.length ?? 0} icon={<CalendarDays className="h-6 w-6" />} accent="brand" />
        </Reveal>
        <Reveal delay={0.05}>
          <StatCard label="Étudiants" value={studentIds.length} icon={<Users className="h-6 w-6" />} accent="violet" />
        </Reveal>
        <Reveal delay={0.1}>
          <StatCard label="Paiements dus" value={dueCount} icon={<Wallet className="h-6 w-6" />} accent="amber" />
        </Reveal>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Reveal>
          <section id="sessions" className="scroll-mt-24">
            <SectionTitle title="Appel / Présences" icon={<CalendarDays className="h-5 w-5" />} />
            <SessionRoll sessions={rollSessions} />
          </section>
        </Reveal>
        <Reveal delay={0.05}>
          <section id="docs" className="scroll-mt-24">
            <SectionTitle title="Documents" icon={<FileText className="h-5 w-5" />} />
            <DocumentDropzone role={user.role} />
          </section>
        </Reveal>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Reveal>
          <section id="progress" className="scroll-mt-24">
            <SectionTitle title="Saisir un progrès" icon={<BarChart3 className="h-5 w-5" />} />
            <ProgressForm
              studentId={studentIds[0] ?? ""}
              courses={(courses ?? []).map((c) => ({ id: c.id, subject: c.subject }))}
            />
          </section>
        </Reveal>
        <Reveal delay={0.05}>
          <section id="payments" className="scroll-mt-24">
            <SectionTitle title="Paiements" icon={<Wallet className="h-5 w-5" />} />
            <PaymentForm
              students={(studentsForSelect.data ?? []).map((s) => ({ id: s.id, full_name: s.full_name }))}
            />
          </section>
        </Reveal>
      </div>

      <Reveal>
        <Card>
          <h3 className="mb-3 font-semibold text-ink-900">Suivi des paiements</h3>
          {(payments?.length ?? 0) === 0 ? (
            <EmptyState>Aucun paiement enregistré.</EmptyState>
          ) : (
            <PaymentList
              initial={(payments ?? []).map((p) => ({
                id: p.id,
                amount: p.amount,
                period: p.period,
                status: p.status,
                student_name: (p.student as unknown as { full_name: string })?.full_name,
              }))}
            />
          )}
        </Card>
      </Reveal>

      <Reveal>
        <section>
          <SectionTitle title="Messagerie" icon={<MessageSquare className="h-5 w-5" />} />
          <MessageComposer meId={user.id} recipients={recipients} />
        </section>
      </Reveal>
    </div>
  );
}
