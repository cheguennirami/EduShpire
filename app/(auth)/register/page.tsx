import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth-helpers";
import { Card, Button } from "@/components/ui";
import Link from "next/link";

/**
 * No open self-service registration (business rule #3).
 * Accounts are provisioned by the tenant admin via the admin dashboard.
 * This page explains the policy and links back to login.
 */
export default async function RegisterInfoPage() {
  const user = await getSessionUser();
  if (user?.role === "admin") redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="max-w-md text-center">
        <h1 className="mb-2 text-xl font-bold text-brand-700">
          Inscription sur invitation
        </h1>
        <p className="mb-4 text-sm text-slate-600">
          L&apos;inscription libre n&apos;est pas autorisée. Les comptes
          (professeurs, parents, étudiants) sont créés par
          l&apos;administrateur de votre établissement.
        </p>
        <Link href="/login">
          <Button className="w-full">Retour à la connexion</Button>
        </Link>
      </Card>
    </div>
  );
}
