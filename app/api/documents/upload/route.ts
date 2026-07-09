import { randomUUID } from "crypto";
import { createServerSupabase, createAdminSupabase } from "@/lib/supabase-server";
import { apiError, apiOk, withAuth } from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";

const BUCKET = "tenant-docs";

export const POST = withAuth(
  ["professeur", "admin", "etudiant"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const admin = createAdminSupabase();
    const { fileName, fileType, course_id, visible_to } = (await req.json()) as {
      fileName: string;
      fileType: string;
      course_id?: string | null;
      visible_to?: string[];
    };
    if (!fileName) return apiError("fileName_required", 422);

    // Tenant-prefixed path enforces storage isolation + signed-URL gating.
    const path = `${user.tenantId}/${randomUUID()}-${fileName.replace(
      /\s+/g,
      "_"
    )}`;

    const { data: signed, error: signErr } =
      await admin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (signErr) return apiError(signErr.message);

    const { data: doc, error: insErr } = await sb
      .from("documents")
      .insert({
        tenant_id: user.tenantId,
        course_id: course_id ?? null,
        uploaded_by: user.id,
        storage_path: path,
        file_type: fileType,
        visible_to: visible_to ?? ["professeur", "etudiant"],
      })
      .select()
      .single();
    if (insErr) return apiError(insErr.message);

    return apiOk({
      documentId: doc.id,
      uploadUrl: signed.signedUrl,
      path,
    });
  }
);
