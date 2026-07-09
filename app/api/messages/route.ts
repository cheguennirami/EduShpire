import { createServerSupabase } from "@/lib/supabase-server";
import { apiError, apiOk, withAuth } from "@/lib/auth-helpers";
import type { SessionUser } from "@/lib/types";

export const GET = withAuth(
  ["admin", "professeur", "parent", "etudiant"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { data, error } = await sb
      .from("messages")
      .select(
        "id, content, created_at, sender_id, recipient_id, sender:profiles!messages_sender_id_fkey(full_name), recipient:profiles!messages_recipient_id_fkey(full_name)"
      )
      .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order("created_at", { ascending: true });
    if (error) return apiError(error.message);
    return apiOk(data);
  }
);

export const POST = withAuth(
  ["admin", "professeur", "parent", "etudiant"],
  async (req, ctx, user: SessionUser) => {
    const sb = createServerSupabase();
    const { recipient_id, content } = (await req.json()) as {
      recipient_id: string;
      content: string;
    };
    if (!recipient_id || !content?.trim()) {
      return apiError("invalid_payload", 422);
    }

    const { data, error } = await sb
      .from("messages")
      .insert({
        tenant_id: user.tenantId,
        sender_id: user.id,
        recipient_id,
        content: content.trim(),
      })
      .select()
      .single();
    if (error) return apiError(error.message, 400);
    return apiOk(data, 201);
  }
);
