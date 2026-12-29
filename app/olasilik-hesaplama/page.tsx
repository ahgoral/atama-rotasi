"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Position = {
  id: string;
  province: string | null;
  position_title: string;
  unit_name: string | null;
  quota: number;
};
type Demand = { position_id: string; candidate_count: number; top5_count: number | null };
type Preference = { position_id: string; preference_order: number };

const SCENARIOS = [
  { label: "Düşük dış talep", coverage: 0.5, description: "Platform adayların yaklaşık %50'sini temsil ediyor varsayımı." },
  { label: "Orta dış talep", coverage: 0.25, description: "Platform adayların yaklaşık %25'ini temsil ediyor varsayımı." },
  { label: "Yüksek dış talep", coverage: 0.1, description: "Platform adayların yaklaşık %10'unu temsil ediyor varsayımı." },
];

function poissonChance(quota: number, lambda: number) {
  if (quota <= 0) return 0;
  let term = Math.exp(-lambda);
  let sum = term;
  for (let k = 1; k < quota; k++) {
    term *= lambda / k;
    sum += term;
  }
  return Math.max(0, Math.min(1, sum));
}

export default function ProbabilityCalculatorPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [demand, setDemand] = useState<Record<string, Demand>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) throw new Error("Olasılık hesabı için önce giriş yapın.");
        const [{ data: profile, error: profileError }, { data: period, error: periodError }] = await Promise.all([
          supabase.from("candidate_profiles").select("branch").eq("id", user.id).single(),
          supabase.from("appointment_periods").select("id").eq("slug", "132-donem-dhy-2026").single(),
        ]);
        if (profileError) throw profileError;
        if (periodError) throw periodError;
        const [{ data: saved, error: savedError }, { data: positionRows, error: positionError }, { data: demandRows, error: demandError }] = await Promise.all([
          supabase.from("candidate_preferences").select("position_id, preference_order")
            .eq("candidate_id", user.id).eq("period_id", period.id).order("preference_order", { ascending: true }),
          supabase.from("positions").select("id, province, position_title, unit_name, quota")
            .eq("period_id", period.id).eq("branch", profile.branch).limit(5000),
          supabase.rpc("get_position_demand", { p_period_id: period.id, p_branch: profile.branch }),
        ]);
        if (savedError) throw savedError;
        if (positionError) throw positionError;
        if (demandError) throw demandError;
        if (!active) return;
        setPreferences((saved ?? []) as Preference[]);
        setPositions((positionRows ?? []) as Position[]);
        setDemand(Object.fromEntries(((demandRows ?? []) as Demand[]).map(row => [row.position_id, row])));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Olasılık hesabı yüklenemedi.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const rows = useMemo(() => preferences.map(pref => {
    const position = positions.find(p => p.id === pref.position_id);
    return position ? { ...position, preference_order: pref.preference_order, demand: demand[position.id] } : null;
  }).filter((row): row is NonNullable<typeof row> => Boolean(row)), [preferences, positions, demand]);

  return (
    <main className="container" style={{ paddingTop: 36, paddingBottom: 80 }}>
      <Link href="/tercihlerim" className="text-link">← Tercihlerim</Link>
      <div style={{ marginTop: 22 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Aday paneli</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(30px, 5vw, 42px)", marginBottom: 8 }}>Yerleşme olasılığı tahmini</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>Kaydettiğiniz tercihler için farklı dış aday talebi varsayımlarını karşılaştırın.</p>
      </div>
      <section className="panel" style={{ padding: 16, marginTop: 18, borderLeft: "4px solid #b0d8b6" }}>
        <strong>Bu bir tahmindir:</strong> Resmî kura algoritmasını veya platform dışındaki adayların gerçek tercihlerini bilmediğimiz için sonuçlar garanti ya da resmî olasılık değildir. Hesap, platform talebini varsayılan kapsama oranıyla ölçekler ve kadro kontenjanına göre yaklaşık bir gösterge üretir. Adayların tercih sıralarının birbirini etkilediği kura turları tam olarak simüle edilmez; bu nedenle yüzdeler gerçek yerleşme ihtimali olarak yorumlanmamalıdır. Az verili kadrolarda oran gösterilmez.
      </section>
      {loading && <section className="panel" style={{ padding: 20, marginTop: 18 }}>Hesaplama hazırlanıyor…</section>}
      {error && <p role="alert" style={{ color: "#b42318", background: "#fff1f0", padding: 12, borderRadius: 8 }}>{error}</p>}
      {!loading && !error && preferences.length === 0 && <section className="panel" style={{ padding: 22, marginTop: 18 }}>
        Henüz tercihiniz yok. Önce tercih listenizi oluşturup kaydedin.
      </section>}
      {!loading && !error && preferences.length > 0 && <>
        <section className="panel" style={{ padding: 18, marginTop: 18 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Senaryolar nasıl okunmalı?</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            {SCENARIOS.map(s => <div key={s.label} style={{ background: "#f5f8f5", borderRadius: 10, padding: 13 }}>
              <strong>{s.label}</strong>
              <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 13 }}>{s.description}</p>
            </div>)}
          </div>
        </section>
        {rows.map(row => {
          const d = row.demand;
          return <section className="panel" key={row.id} style={{ padding: 18, marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <span className="eyebrow">Tercih sırası: {row.preference_order}</span>
                <h2 style={{ margin: "6px 0", fontSize: 19 }}>{row.province || "İl belirtilmemiş"} · {row.position_title}</h2>
                <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>{row.unit_name || "Birim belirtilmemiş"} · Kontenjan: {row.quota}</p>
              </div>
              <div style={{ textAlign: "right", minWidth: 120 }}>
                <strong>{d ? d.candidate_count : "3'ten az"}</strong>
                <div style={{ color: "var(--muted)", fontSize: 12 }}>Platform tercihi</div>
                <div style={{ color: "var(--muted)", fontSize: 12 }}>İlk 5: {d?.top5_count == null ? "yetersiz veri" : d.top5_count}</div>
              </div>
            </div>
            {d && d.top5_count != null ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginTop: 16 }}>
              {SCENARIOS.map(s => {
                const platformStrongDemand = Math.max(0, d.top5_count! + 0.25 * (d.candidate_count - d.top5_count!));
                const expectedCompetitors = Math.max(0, platformStrongDemand / s.coverage - 1);
                const chance = poissonChance(row.quota, expectedCompetitors);
                return <div key={s.label} style={{ border: "1px solid #e4eae4", borderRadius: 10, padding: 13 }}>
                  <div style={{ color: "var(--muted)", fontSize: 12 }}>{s.label}</div>
                  <div style={{ fontSize: 25, fontWeight: 800, marginTop: 4 }}>%{(chance * 100).toFixed(1).replace(".", ",")}</div>
                  <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 5 }}>Yaklaşık gösterge</div>
                </div>;
              })}
            </div> : <p style={{ marginTop: 14, color: "var(--muted)", fontSize: 13 }}>Bu kadroda güvenilir bir tahmin göstermek için yeterli anonim talep verisi henüz oluşmadı. En az 3 aday eşiği karşılanmalı.</p>}
          </section>;
        })}
      </>}
    </main>
  );
}
