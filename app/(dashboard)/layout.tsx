import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth-helpers";
import DashboardShell from "@/components/layout/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <DashboardShell
      fullName={user.fullName}
      role={user.role}
      email={user.email}
    >
      {children}
    </DashboardShell>
  );
}
