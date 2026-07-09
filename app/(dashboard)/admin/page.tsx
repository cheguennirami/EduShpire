import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSessionUser, requireRole } from "@/lib/auth-helpers";
import { Card, Badge } from "@/components/ui";
import CreateUserForm from "@/components/forms/CreateUserForm";
import LinkForm from "@/components/forms/LinkForm";
import LinkList from "@/components/forms/LinkList";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!requireRole(user, "admin")) redirect(`/${user.role}`);

  const sb = createServerSupabase();
  const [{ data: profiles }, { data: courses }, { data: links }, { count }] =
    await Promise.all([
      sb
        .from("profiles")
        .select("id, full_name, role, phone")
        .order("created_at"),
      sb.from("courses").select("id, subject, professor_id"),
      sb.from("parent_student_links").select(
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Administration</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500">Utilisateurs</p>
          <p className="text-3xl font-bold text-brand-700">{count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Cours</p>
          <p className="text-3xl font-bold text-brand-700">
            {courses?.length ?? 0}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Liens parent→élève</p>
          <p className="text-3xl font-bold text-brand-700">
            {links?.length ?? 0}
          </p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <CreateUserForm />
        <LinkForm
          parents={parents.map((p) => ({ id: p.id, full_name: p.full_name }))}
          students={students.map((s) => ({
            id: s.id,
            full_name: s.full_name,
          }))}
        />
      </div>

      <Card>
        <h3 className="mb-3 font-semibold">Liens à valider</h3>
        <LinkList initial={(links as never) ?? []} />
      </Card>

      <Card>
        <h3 className="mb-3 font-semibold">Utilisateurs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="py-2">Nom</th>
                <th>Rôle</th>
                <th>Téléphone</th>
              </tr>
            </thead>
            <tbody>
              {(profiles ?? []).map((p) => (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-2">{p.full_name}</td>
                  <td>
                    <Badge tone={roleTone[p.role] ?? "slate"}>{p.role}</Badge>
                  </td>
                  <td>{p.phone ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
