import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase-server";
import {
  getSessionUser,
  apiError,
  apiOk,
  assignAppMetadata,
} from "@/lib/auth-helpers";
import type { Role } from "@/lib/types";

/**
 * Admin-only account provisioning (no self-service registration).
 * Uses service_role to create the auth user and set role/tenant_id in
 * app_metadata (server-controlled, never client-mutable user_metadata).
 */
export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin) return apiError("unauthenticated", 401);
  if (admin.role !== "admin") return apiError("forbidden", 403);

  const body = await req.json();
  const { email, password, full_name, phone, role } = body as {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    role: Role;
  };

  if (!email || !password || !full_name || !role) {
    return apiError("missing_fields", 422);
  }
  if (!["admin", "professeur", "parent", "etudiant"].includes(role)) {
    return apiError("invalid_role", 422);
  }

  const adminSb = createAdminSupabase();

  const { data: created, error: createErr } =
    await adminSb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      // user_metadata stays client-safe; role/tenant live in app_metadata.
      user_metadata: { full_name },
    });
  if (createErr || !created.user) {
    return apiError(createErr?.message ?? "create_failed", 400);
  }

  const userId = created.user.id;

  const { error: profErr } = await adminSb.from("profiles").insert({
    id: userId,
    tenant_id: admin.tenantId,
    role,
    full_name,
    phone: phone ?? null,
  });
  if (profErr) {
    await adminSb.auth.admin.deleteUser(userId);
    return apiError(profErr.message, 400);
  }

  const { error: metaErr } = await assignAppMetadata(
    adminSb,
    userId,
    role,
    admin.tenantId
  );
  if (metaErr) return apiError(metaErr.message, 400);

  return apiOk({ id: userId, email }, 201);
}
