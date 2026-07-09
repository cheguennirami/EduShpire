import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/**
 * Server client bound to the current user's session (read from cookies).
 * RLS policies apply — this is the PRIMARY data-access client for API
 * routes, server components, and server actions.
 */
export const createServerSupabase = (): SupabaseClient => {
  const cookieStore = cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch {
          /* called from a Server Component; ignore */
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: "", ...options });
        } catch {
          /* ignore */
        }
      },
    },
  });
};

/**
 * SERVICE ROLE client — BYPASSES RLS.
 * ONLY for privileged server-only operations: creating users and writing
 * their `app_metadata` (role + tenant_id) which must never be client-mutable.
 * Never import this into client code.
 */
export const createAdminSupabase = (): SupabaseClient =>
  createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
