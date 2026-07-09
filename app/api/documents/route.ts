import { createServerSupabase, createAdminSupabase } from "@/lib/supabase-server";
import { apiError, apiOk, withAuth } from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";

const BUCKET = "tenant-docs";

/** GET signed download URLs for documents the user may access. */
export const GET = withAuth(
  ["admin", "professeur", "parent", "etudiant"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const admin = createAdminSupabase();
    const courseId = new URL(req.url).searchParams.get("course_id");

    let q = sb.from("documents").select("*");
    if (courseId) q = q.eq("course_id", courseId);
    const { data: docs, error } = await q.order("created_at", {
      ascending: false,
    });
    if (error) return apiError(error.message);

    const withUrls = await Promise.all(
      docs.map(async (d) => {
        const { data } = await admin.storage
          .from(BUCKET)
          .createSignedUrl(d.storage_path, 60);
        return { ...d, url: data?.signedUrl ?? null };
      })
    );
    return apiOk(withUrls);
  }
);
