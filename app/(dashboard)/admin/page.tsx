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
import CreateUserForm from "@/components/forms/CreateUserForm";
import LinkForm from "@/components/forms/LinkForm";
import LinkList from "@/components/forms/LinkList";
import { Users, BookOpen, Link2, Wallet, LayoutDashboard } from "lucide-react";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!requireRole(user, "admin")) redirect(`/${user.role}`);

  const sb = createServerSupabase();
  const [{ data: profiles }, { data: courses }, { data: links }, { count }] =
    await Promise.all([
      sb.from("profiles").select("id, full_name, role, phone").order("created_at"),
      sb.from("courses").select("id, subject, professor_id"),
      sb
        .from("parent_student_links")
        .select(
          "id, validated_by, parent:profiles!parent_student_links_parent_id_fkey(full_name), student:profiles!parent_student_links_student_id_fkey(full_name)"
        ),
      sb.from("profiles").select("*", { count: "exact", head: true }),
    ]);

  const parents = (profiles ?? []).filter((p) => p.role === "parent");
  const students = (profiles ?? []).filter((p) => p.role === "etudiant");

  const roleTone: Record<string, "brand" | "green" | "amber" | "slate"> = {
    admin: "brand",
    professeur: "green",
    parent: "amber",
    etudiant: "slate",
  };

  const pendingLinks = (links ?? []).filter((l) => !l.validated_by).length;

  return (
    <div className="space-y-6">
      <Reveal>
        <PageHero
          title="Administration"
          subtitle="Gérez utilisateurs, cours et liens parent ↔ élève"
          icon={<LayoutDashboard className="h-7 w-7" />}
          accent="brand"
        />
      </Reveal>

      <div id="overview" className="scroll-mt-24 grid gap-4 sm:grid-cols-3">
        <Reveal>
          <StatCard label="Utilisateurs" value={count ?? 0} icon={<Users className="h-6 w-6" />} accent="brand" />
        </Reveal>
        <Reveal delay={0.05}>
          <StatCard label="Cours" value={courses?.length ?? 0} icon={<BookOpen className="h-6 w-6" />} accent="violet" />
        </Reveal>
        <Reveal delay={0.1}>
          <StatCard label="Liens en attente" value={pendingLinks} icon={<Link2 className="h-6 w-6" />} accent="amber" hint="à valider" />
        </Reveal>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Reveal>
          <CreateUserForm />
        </Reveal>
        <Reveal delay={0.05}>
          <LinkForm
            parents={parents.map((p) => ({ id: p.id, full_name: p.full_name }))}
            students={students.map((s) => ({ id: s.id, full_name: s.full_name }))}
          />
        </Reveal>
      </div>

      <Reveal>
        <section id="users" className="scroll-mt-24">
          <SectionTitle title="Utilisateurs" icon={<Users className="h-5 w-5" />} />
          <Card>
            {(profiles?.length ?? 0) === 0 ? (
              <EmptyState>Aucun utilisateur pour le moment.</EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-100 text-left text-ink-400">
                      <th className="py-2.5">Nom</th>
                      <th>Rôle</th>
                      <th>Téléphone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles?.map((p) => (
                      <tr key={p.id} className="border-b border-ink-50 transition hover:bg-ink-50/60">
                        <td className="py-2.5 font-medium text-ink-900">{p.full_name}</td>
                        <td>
                          <Badge tone={roleTone[p.role] ?? "slate"}>{p.role}</Badge>
                        </td>
                        <td className="text-ink-500">{p.phone ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </section>
      </Reveal>

      <Reveal>
        <section id="courses" className="scroll-mt-24">
          <SectionTitle title="Cours" icon={<BookOpen className="h-5 w-5" />} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(courses ?? []).map((c) => (
              <Card key={c.id} hover className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <p className="font-semibold text-ink-900">{c.subject}</p>
              </Card>
            ))}
            {(courses?.length ?? 0) === 0 && (
              <EmptyState>Aucun cours.</EmptyState>
            )}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section id="links" className="scroll-mt-24">
          <SectionTitle title="Liens parent ↔ élève" icon={<Link2 className="h-5 w-5" />} />
          <Card>
            <LinkList initial={(links as never) ?? []} />
          </Card>
        </section>
      </Reveal>
    </div>
  );
}
