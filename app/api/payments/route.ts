import { createServerSupabase } from "@/lib/supabase-server";
import {
  getSessionUser,
  apiError,
  apiOk,
  withAuth,
} from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";
import type { PaymentStatus } from "@/types/database";

export const GET = withAuth(
  ["admin", "professeur", "parent"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const studentId = new URL(req.url).searchParams.get("student_id");
    let query = sb.from("payments").select("*");
    if (studentId) query = query.eq("student_id", studentId);
    if (user.role === "parent") {
      query = query.in(
        "student_id",
        (
          await sb
            .from("parent_student_links")
            .select("student_id")
            .eq("parent_id", user.id)
            .not("validated_by", "is", null)
        ).data?.map((l) => l.student_id) ?? [""]
      );
    }
    const { data, error } = await query.order("created_at", {
      ascending: false,
    });
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);

export const POST = withAuth(
  ["admin"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const body = await req.json();
    const { data, error } = await sb
      .from("payments")
      .insert({
        tenant_id: user.tenantId,
        student_id: body.student_id,
        amount: body.amount,
        period: body.period,
        status: (body.status ?? "en_attente") as PaymentStatus,
      })
      .select()
      .single();
    if (error) return apiError(error.message);
    return apiOk(data, 201);
  }
);

/** Mark a payment as received/paid (Admin full; Professor marks own kids). */
export const PUT = withAuth(
  ["admin", "professeur"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { id, status } = (await req.json()) as {
      id: string;
      status: PaymentStatus;
    };
    if (!id) return apiError("id_required", 422);

    const update: Record<string, unknown> = { status };
    if (status === "paye") {
      update.marked_by = user.id;
      update.marked_at = new Date().toISOString();
    }

    const { data, error } = await sb
      .from("payments")
      .update(update)
      .eq("id", id)
      .select()
      .single();
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);
