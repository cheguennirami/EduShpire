import { createServerSupabase } from "@/lib/supabase-server";
import {
  getSessionUser,
  apiError,
  apiOk,
  withAuth,
} from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";

export const GET = withAuth(
  ["admin", "professeur", "parent", "etudiant"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const sessionId = new URL(req.url).searchParams.get("session_id");
    if (!sessionId) return apiError("session_id_required", 422);

    const { data, error } = await sb
      .from("attendance")
      .select("*")
      .eq("session_id", sessionId);
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);

export const POST = withAuth(
  ["professeur", "admin"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { session_id, records } = (await req.json()) as {
      session_id: string;
      records: { student_id: string; present: boolean }[];
    };
    if (!session_id || !Array.isArray(records)) {
      return apiError("invalid_payload", 422);
    }

    const rows = records.map((r) => ({
      tenant_id: user.tenantId,
      session_id,
      student_id: r.student_id,
      present: r.present,
      recorded_by: user.id,
    }));

    const { error } = await sb
      .from("attendance")
      .upsert(rows, { onConflict: "session_id,student_id" });
    if (error) return apiError(error.message);
    return apiOk({ inserted: rows.length });
  }
);
