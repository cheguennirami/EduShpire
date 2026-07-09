import { createServerSupabase } from "@/lib/supabase-server";
import {
  getSessionUser,
  apiError,
  apiOk,
  withAuth,
} from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";

/**
 * GET /api/students/[id]/progress
 * Admin: any student in tenant | Professor: assigned students
 * Parent: linked children | Student: self only
 */
export const GET = withAuth(
  ["admin", "professeur", "parent", "etudiant"],
  async (req, ctx, user: SessionUser) => {
    const studentId = ctx.params.id;
    const sb = createServerSupabase();

    if (user.role === "etudiant" && user.id !== studentId) {
      return apiError("forbidden", 403);
    }
    if (user.role === "parent") {
      const { data: link } = await sb
        .from("parent_student_links")
        .select("id")
        .eq("parent_id", user.id)
        .eq("student_id", studentId)
        .not("validated_by", "is", null)
        .single();
      if (!link) return apiError("forbidden", 403);
    }

    const { data, error } = await sb
      .from("progress_entries")
      .select("*")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false });
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);

/**
 * POST /api/students/[id]/progress  (Professor / Admin)
 */
export const POST = withAuth(
  ["professeur", "admin"],
  async (req, ctx, user: SessionUser) => {
    const studentId = ctx.params.id;
    const sb = createServerSupabase();
    const body = await req.json();

    const row = {
      tenant_id: user.tenantId,
      student_id: studentId,
      course_id: body.course_id,
      entry_type: body.entry_type,
      score: body.score ?? null,
      max_score: body.max_score ?? null,
      comment: body.comment ?? null,
      recorded_by: user.id,
    };

    const { data, error } = await sb
      .from("progress_entries")
      .insert(row)
      .select()
      .single();
    if (error) return apiError(error.message);
    return apiOk(data, 201);
  }
);
