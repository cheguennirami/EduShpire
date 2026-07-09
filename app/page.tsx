import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth-helpers";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  redirect(`/${user.role}`);
}
