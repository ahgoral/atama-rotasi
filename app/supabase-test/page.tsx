"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Result = { status: "loading" | "success" | "error"; message: string; institutions?: string[] };

export default function SupabaseTestPage() {
  const [result, setResult] = useState<Result>({
    status: "loading",
    message: "Supabase bağlantısı kontrol ediliyor...",
  });

  useEffect(() => {
    let active = true;

    async function testConnection() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("institutions")
          .select("name")
          .order("name");

        if (error) throw error;
        if (active) {
          setResult({
            status: "success",
            message: "Supabase bağlantısı başarılı. Kurum kayıtları okundu.",
            institutions: (data ?? []).map((item) => item.name),
          });
        }
      } catch (error) {
        if (active) {
          setResult({
            status: "error",
            message: error instanceof Error ? error.message : "Bilinmeyen bağlantı hatası.",
          });
        }
      }
    }

    void testConnection();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main style={{ maxWidth: 720, margin: "64px auto", padding: 24, fontFamily: "Arial, sans-serif" }}>
      <h1>Atama Rotası · Supabase bağlantı testi</h1>
      <p>{result.message}</p>
      {result.status === "loading" && <p>Kontrol ediliyor…</p>}
      {result.status === "success" && (
        <>
          <h2>Kayıtlı kurumlar</h2>
          <ul>{result.institutions?.map((name) => <li key={name}>{name}</li>)}</ul>
        </>
      )}
      {result.status === "error" && (
        <p style={{ color: "#b42318" }}>Hata ayrıntısı: {result.message}</p>
      )}
      <p><a href="/">Ana sayfaya dön</a></p>
    </main>
  );
}
