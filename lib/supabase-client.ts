import { createBrowserClient as createSsrBrowser } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Browser client (anon key) using @supabase/ssr so the session is persisted in
 * cookies and is readable by Server Components / Route Handlers (RLS enforced
 * via the verified JWT). This is what makes post-login redirects work.
 *
 * Lazily instantiated via a Proxy so importing this module at build time
 * (when env vars may be absent) does not throw.
 */
let _browser: SupabaseClient | null = null;
const getBrowser = (): SupabaseClient => {
  if (!_browser) {
    _browser = createSsrBrowser(url, anonKey);
  }
  return _browser;
};

export const createBrowserClient = getBrowser;

export const supabaseBrowser = new Proxy({} as SupabaseClient, {
  get: (_t, prop) =>
    (getBrowser() as unknown as Record<string, unknown>)[prop as string],
});
