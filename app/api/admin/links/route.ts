import { createServerSupabase } from "@/lib/supabase-server";
import { apiError, apiOk, withAuth } from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";

export const GET = withAuth(
  ["admin"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { data, error } = await sb
      .from("parent_student_links")
      .select(
        "id, validated_by, created_at, parent:profiles!parent_student_links_parent_id_fkey(full_name), student:profiles!parent_student_links_student_id_fkey(full_name)"
      )
      .order("created_at", { ascending: false });
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);

export const POST = withAuth(
  ["admin"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { parent_id, student_id } = (await req.json()) as {
      parent_id: string;
      student_id: string;
    };
    if (!parent_id || !student_id) return apiError("invalid_payload", 422);

    const { data, error } = await sb
      .from("parent_student_links")
      .insert({
        tenant_id: user.tenantId,
        parent_id,
        student_id,
      })
      .select()
      .single();
    if (error) return apiError(error.message, 400);
    return apiOk(data, 201);
  }
);

export const PUT = withAuth(
  ["admin"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { id, action } = (await req.json()) as {
      id: string;
      action: "validate" | "unvalidate";
    };
    const { data, error } = await sb
      .from("parent_student_links")
      .update({ validated_by: action === "validate" ? user.id : null })
      .eq("id", id)
      .select()
      .single();
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);
