import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let supabasePromise: Promise<SupabaseClient> | null = null;

/**
 * Loads the public Supabase configuration from the running Cloudflare Worker.
 * This avoids relying on NEXT_PUBLIC values being injected during the build.
 */
export function getSupabaseBrowserClient(): Promise<SupabaseClient> {
  if (!supabasePromise) {
    supabasePromise = (async () => {
      const response = await fetch("/api/public-config", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Supabase yapılandırması Cloudflare üzerinden alınamadı.");
      }

      const config = (await response.json()) as {
        supabaseUrl?: string;
        supabasePublishableKey?: string;
      };

      if (!config.supabaseUrl || !config.supabasePublishableKey) {
        throw new Error(
          "Supabase yapılandırması eksik. Cloudflare Runtime variables bölümünü kontrol edin."
        );
      }

      return createClient(config.supabaseUrl, config.supabasePublishableKey);
    })();
  }

  return supabasePromise;
}
