import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../../src/types/database.ts";
import { createResendClient } from "../_shared/resend-client.ts";
import { processDigests } from "./digest.ts";
import { handleDigest } from "./handler.ts";

Deno.serve((request) =>
  handleDigest(request, Deno.env.get("DIGEST_CRON_SECRET"), () => {
    const url = Deno.env.get("SUPABASE_URL");
    // Retain the legacy key only until all environments supply the new default key.
    const adminKey: unknown =
      JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ??
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (
      !url || typeof adminKey !== "string" || !adminKey.trim() || !resendKey
    ) {
      throw new Error("missing digest configuration");
    }
    const db = createClient<Database>(url, adminKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    return processDigests(db, createResendClient(resendKey), new Date());
  })
);
