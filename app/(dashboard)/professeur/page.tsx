import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSessionUser, requireRole } from "@/lib/auth-helpers";
import { Card } from "@/components/ui";
import ProgressForm from "@/components/forms/ProgressForm";
import PaymentForm from "@/components/forms/PaymentForm";
import PaymentList from "@/components/forms/PaymentList";
import DocumentDropzone from "@/components/forms/DocumentDropzone";
import SessionRoll from "@/components/forms/SessionRoll";
import MessageComposer from "@/components/forms/MessageComposer";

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

  // Sessions for prof's courses + enrolled students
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

  // Payments for prof's students
  const { data: enrollRows } = await sb
    .from("enrollments")
    .select("student_id")
    .in("course_id", courseIds.length ? courseIds : ["__none__"]);
  const studentIds = [
    ...new Set((enrollRows ?? []).map((e) => e.student_id)),
  ];

  const { data: payments } = await sb
    .from("payments")
    .select("id, amount, period, status, student:profiles!payments_student_id_fkey(full_name)")
    .in("student_id", studentIds.length ? studentIds : ["__none__"]);

  const studentsForSelect = await sb
    .from("profiles")
    .select("id, full_name")
    .in("id", studentIds.length ? studentIds : ["__none__"]);

  // Recipients for messaging: enrolled students + their parents
  const { data: parents } = await sb
    .from("parent_student_links")
    .select("parent:profiles!parent_student_links_parent_id_fkey(id, full_name)")
    .in("student_id", studentIds.length ? studentIds : ["__none__"])
    .not("validated_by", "is", null);

  const recipients = [
    ...(studentsForSelect.data ?? []).map((s) => ({
      id: s.id,
      full_name: s.full_name,
    })),
    ...((parents ?? []).map(
      (p) => (p.parent as unknown as { id: string; full_name: string })
    ) ?? []),
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Espace Professeur</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <SessionRoll sessions={rollSessions} />
        <DocumentDropzone role={user.role} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ProgressForm
          studentId={studentIds[0] ?? ""}
          courses={(courses ?? []).map((c) => ({ id: c.id, subject: c.subject }))}
        />
        <PaymentForm
          students={(studentsForSelect.data ?? []).map((s) => ({
            id: s.id,
            full_name: s.full_name,
          }))}
        />
      </div>

      <Card>
        <h3 className="mb-3 font-semibold">Suivi des paiements</h3>
        <PaymentList
          initial={(payments ?? []).map((p) => ({
            id: p.id,
            amount: p.amount,
            period: p.period,
            status: p.status,
            student_name: (p.student as unknown as { full_name: string })
              ?.full_name,
          }))}
        />
      </Card>

      <MessageComposer meId={user.id} recipients={recipients} />
    </div>
  );
}
