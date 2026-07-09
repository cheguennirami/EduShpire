import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabase } from "./supabase-server";
import type { Role, SessionUser } from "./types";

/**
 * Resolve the authenticated user from the session, extracting role + tenant_id
 * strictly from `app_metadata` (server-verified JWT, never user_metadata).
 */
export async function getSessionUser(
  supabase?: SupabaseClient
): Promise<SessionUser | null> {
  const sb = supabase ?? createServerSupabase();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;

  const am = (user.app_metadata ?? {}) as {
    role?: Role;
    tenant_id?: string;
  };
  if (!am.role || !am.tenant_id) return null;

  const { data: profile } = await sb
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? null,
    fullName: profile?.full_name ?? null,
    role: am.role,
    tenantId: am.tenant_id,
  };
}

/** Throw-style guard for server components: returns user or redirects. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthRedirect("/login");
  return user;
}

export class AuthRedirect extends Error {
  constructor(public to: string) {
    super(to);
  }
}

/** Guard enforcing one of the allowed roles. */
export function requireRole(user: SessionUser, ...roles: Role[]): boolean {
  return roles.includes(user.role);
}

/**
 * Ownership / tenant verification helper. Confirms a target resource belongs
 * to the user's tenant. Pair with role checks per the Permissions Matrix.
 */
export async function belongsToTenant(
  supabase: SupabaseClient,
  table: string,
  id: string,
  tenantId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from(table as string)
    .select("tenant_id")
    .eq("id", id)
    .single();
  if (error || !data) return false;
  return (data as { tenant_id: string }).tenant_id === tenantId;
}

/** Standard JSON error response for API routes. */
export function apiError(message: string, status = 403) {
  return NextResponse.json({ error: message }, { status });
}

export function apiOk(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status });
}

/**
 * Higher-order wrapper for API route handlers enforcing role + same-tenant.
 * The handler receives (req, ctx, user). 401 if unauthenticated, 403 if role
 * mismatch. Tenant scoping is additionally enforced by RLS on the DB.
 */
export function withAuth(
  roles: Role[],
  handler: (
    req: Request,
    ctx: { params: Record<string, string> },
    user: SessionUser
  ) => Promise<Response>
) {
  return async (
    req: Request,
    ctx: { params: Record<string, string> }
  ): Promise<Response> => {
    const user = await getSessionUser();
    if (!user) return apiError("unauthenticated", 401);
    if (!requireRole(user, ...roles)) return apiError("forbidden", 403);
    return handler(req, ctx, user);
  };
}

/** Set role + tenant_id into app_metadata (service-role only). */
export async function assignAppMetadata(
  supabase: SupabaseClient,
  userId: string,
  role: Role,
  tenantId: string
) {
  return supabase.auth.admin.updateUserById(userId, {
    // app_metadata is server-controlled; user_metadata stays client-safe.
    app_metadata: { role, tenant_id: tenantId },
  });
}
