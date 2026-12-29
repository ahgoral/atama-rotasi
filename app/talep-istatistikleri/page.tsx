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

export default function DemandStatsPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [demand, setDemand] = useState<Record<string, Demand>>({});
  const [branch, setBranch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) throw new Error("Talep istatistiklerini görmek için giriş yapın.");
        const [{ data: profile, error: profileError }, { data: period, error: periodError }] = await Promise.all([
          supabase.from("candidate_profiles").select("branch").eq("id", user.id).single(),
          supabase.from("appointment_periods").select("id").eq("slug", "132-donem-dhy-2026").single(),
        ]);
        if (profileError) throw profileError;
        if (periodError) throw periodError;
        const [{ data: positionRows, error: positionError }, { data: demandRows, error: demandError }] = await Promise.all([
          supabase.from("positions").select("id, province, position_title, unit_name, quota")
            .eq("period_id", period.id).eq("branch", profile.branch).order("province", { ascending: true }).limit(5000),
          supabase.rpc("get_position_demand", { p_period_id: period.id, p_branch: profile.branch }),
        ]);
        if (positionError) throw positionError;
        if (demandError) throw demandError;
        if (!active) return;
        setBranch(profile.branch);
        setPositions((positionRows ?? []) as Position[]);
        setDemand(Object.fromEntries(((demandRows ?? []) as Demand[]).map((row) => [row.position_id, row])));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "İstatistikler yüklenemedi.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const provinces = useMemo(() => [...new Set(positions.map(p => p.province).filter((v): v is string => Boolean(v)))].sort((a,b) => a.localeCompare(b, "tr")), [positions]);
  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    return positions.filter(p => (!province || p.province === province) &&
      (!term || [p.province, p.position_title, p.unit_name].some(v => v?.toLocaleLowerCase("tr-TR").includes(term))));
  }, [positions, province, search]);

  return (
    <main className="container" style={{ paddingTop: 36, paddingBottom: 80 }}>
      <Link href="/tercihlerim" className="text-link">← Tercihlerim</Link>
      <div style={{ marginTop: 22 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Aday paneli</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(30px, 5vw, 42px)", marginBottom: 8 }}>Kadro talep istatistikleri</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>Branşınız: <strong>{branch || "—"}</strong>. Tercih yoğunluğunu inceleyin.</p>
      </div>
      <section className="panel" style={{ padding: 16, marginTop: 18, borderLeft: "4px solid #b0d8b6" }}>
        <strong>Önemli:</strong> Bu veriler yalnızca Atama Rotası üzerinden kaydedilen tercihleri gösterir; tüm DHY adaylarını temsil etmez. 3 kişiden az tercih içeren kadrolarda kesin sayı gizlenir.
      </section>
      {loading && <section className="panel" style={{ padding: 20, marginTop: 18 }}>İstatistikler yükleniyor…</section>}
      {error && <p role="alert" style={{ color: "#b42318", background: "#fff1f0", padding: 12, borderRadius: 8 }}>{error}</p>}
      {!loading && !error && <>
        <section className="panel" style={{ padding: 18, marginTop: 18 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Kadro, hastane veya birim ara" style={{ flex: "2 1 230px", padding: 11, border: "1px solid #dce4dd", borderRadius: 8 }} />
            <select value={province} onChange={e => setProvince(e.target.value)} style={{ flex: "1 1 170px", padding: 11, border: "1px solid #dce4dd", borderRadius: 8, background: "white" }}>
              <option value="">Tüm iller</option>
              {provinces.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>{visible.length.toLocaleString("tr-TR")} kadro listeleniyor.</p>
          <div className="table-scroll table-stats" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700, fontSize: 14 }}>
              <thead><tr style={{ textAlign: "left", background: "#f5f8f5" }}>
                {["İl", "Kadro / Unvan", "Birim", "Münhal", "Platform tercihi", "İlk 5 tercihte"].map(h => <th key={h} style={{ padding: 11 }}>{h}</th>)}
              </tr></thead>
              <tbody>
                {visible.map(p => {
                  const d = demand[p.id];
                  return <tr key={p.id}>
                    <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>{p.province || "—"}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>{p.position_title}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>{p.unit_name || "—"}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #edf0ed", textAlign: "center" }}>{p.quota}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #edf0ed", textAlign: "center" }}>{d ? d.candidate_count : "3'ten az"}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #edf0ed", textAlign: "center" }}>{d?.top5_count == null ? "3'ten az" : d.top5_count}</td>
                  </tr>;
                })}
                {visible.length === 0 && <tr><td colSpan={6} style={{ padding: 22, textAlign: "center" }}>Kadro bulunamadı.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </>}
    </main>
  );
}
