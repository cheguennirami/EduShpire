import { redirect } from "next/navigation";
import { getSessionUser, AuthRedirect } from "@/lib/auth-helpers";
import DashboardHeader from "./_header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user;
  try {
    user = await getSessionUser();
  } catch (e) {
    if (e instanceof AuthRedirect) redirect(e.to);
    throw e;
  }
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen">
      <DashboardHeader fullName={user.fullName} role={user.role} />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
