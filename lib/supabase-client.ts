import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Browser client (anon key). Used for client-side UI interactivity,
 * Realtime subscriptions, and fetching server-signed URLs.
 * RLS is enforced by Supabase using the logged-in user's JWT.
 *
 * Lazily instantiated via a Proxy so importing this module at build time
 * (when env vars may be absent) does not throw.
 */
let _browser: SupabaseClient | null = null;
const getBrowser = (): SupabaseClient => {
  if (!_browser) {
    _browser = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return _browser;
};

export const createBrowserClient = getBrowser;

export const supabaseBrowser = new Proxy({} as SupabaseClient, {
  get: (_t, prop) =>
    (getBrowser() as unknown as Record<string, unknown>)[prop as string],
});
