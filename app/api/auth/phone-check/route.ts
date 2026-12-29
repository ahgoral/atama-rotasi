import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

type Env = {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
};

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function POST(request: Request) {
  try {
    const { env } = getCloudflareContext();
    const variables = env as Env;
    const supabaseUrl = variables.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = variables.SUPABASE_SERVICE_ROLE_KEY;
    const turnstileSecret = variables.TURNSTILE_SECRET_KEY;

    const missingSettings = [
      !supabaseUrl ? "NEXT_PUBLIC_SUPABASE_URL" : null,
      !serviceKey ? "SUPABASE_SERVICE_ROLE_KEY" : null,
      !turnstileSecret ? "TURNSTILE_SECRET_KEY" : null,
    ].filter((value): value is string => Boolean(value));

    if (!supabaseUrl || !serviceKey || !turnstileSecret) {
      return Response.json(
        { error: "Giriş güvenlik ayarları henüz tamamlanmadı.", missingSettings },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await request.json() as { phone?: string; turnstileToken?: string };
    const phone = (body.phone ?? "").replace(/\D/g, "");
    const token = body.turnstileToken ?? "";
    if (!/^\d{10,15}$/.test(phone) || !token) {
      return Response.json({ error: "Telefon numarası ve bot doğrulaması gereklidir." }, { status: 400 });
    }

    const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: turnstileSecret,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") ?? "",
      }),
    });
    const verificationResult = await verification.json() as { success?: boolean };
    if (!verificationResult.success) {
      return Response.json({ error: "Bot doğrulaması geçersiz veya süresi dolmuş. Tekrar deneyin." }, { status: 403 });
    }

    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const ipHash = await sha256(ip + turnstileSecret);
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    };

    const limitResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/auth_phone_lookup_allowed`, {
      method: "POST", headers, body: JSON.stringify({ p_ip_hash: ipHash }),
    });
    if (!limitResponse.ok) throw new Error("İstek sınırı kontrol edilemedi.");
    const allowed = await limitResponse.json() as boolean;
    if (!allowed) return Response.json({ error: "Çok fazla deneme yaptınız. Birkaç dakika sonra tekrar deneyin." }, { status: 429 });

    const lookupResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/auth_candidate_phone_exists`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_phone: phone }),
    });
    if (!lookupResponse.ok) throw new Error("Telefon numarası kontrol edilemedi.");
    const exists = await lookupResponse.json() as boolean;

    return Response.json({ exists }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Telefon numarası şu anda kontrol edilemiyor. Tekrar deneyin." }, { status: 500 });
  }
}
