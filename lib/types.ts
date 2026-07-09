import { Database } from "@/types/database";

export type Role = "admin" | "professeur" | "parent" | "etudiant";

export type SessionUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: Role;
  tenantId: string;
};

export const ROLES: Role[] = ["admin", "professeur", "parent", "etudiant"];
