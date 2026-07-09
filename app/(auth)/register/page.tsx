import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth-helpers";
import { Card, Button } from "@/components/ui";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default async function RegisterInfoPage() {
  const user = await getSessionUser();
  if (user?.role === "admin") redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-4">
      <Card className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mb-2 text-xl font-bold text-ink-900">
          Inscription sur invitation
        </h1>
        <p className="mb-5 text-sm text-ink-600">
          L&apos;inscription libre n&apos;est pas autorisée. Les comptes
          (professeurs, parents, étudiants) sont créés par l&apos;administrateur
          de votre établissement.
        </p>
        <Link href="/login">
          <Button className="w-full">
            <ArrowLeft className="h-4 w-4" />
            Retour à la connexion
          </Button>
        </Link>
      </Card>
    </div>
  );
}
