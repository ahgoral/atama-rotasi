import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

export async function GET() {
  const { env } = getCloudflareContext();
  const variables = env as Record<string, string | undefined>;

  const supabaseUrl = variables.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = variables.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    return Response.json(
      { error: "Supabase Runtime variables are missing." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  return Response.json(
    { supabaseUrl, supabasePublishableKey },
    { headers: { "Cache-Control": "no-store" } }
  );
}
