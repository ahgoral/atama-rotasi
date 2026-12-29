"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Position = {
  id: string;
  position_title: string;
  province: string | null;
  branch: string | null;
  unit_name: string | null;
  quota: number;
  requirements: string | null;
  details: Record<string, string | number | boolean | null> | null;
};

const PAGE_SIZE = 50;

export default function DhyTercihPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [periodTitle, setPeriodTitle] = useState("DHY kadroları");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [province, setProvince] = useState("");
  const [branch, setBranch] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadPositions() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: period, error: periodError } = await supabase
          .from("appointment_periods")
          .select("id, title")
          .eq("appointment_type", "dhy")
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (periodError) throw periodError;
        if (!period) throw new Error("Şu anda yayında olan bir DHY dönemi bulunmuyor.");

        // Supabase REST varsayılan satır limiti 1.000 olabilir.
        // Kayıtların eksiksiz görünmesi için tüm sayfaları sırayla yükle.
        const pageSize = 1000;
        const allRows: Position[] = [];
        for (let offset = 0; ; offset += pageSize) {
          const { data, error: positionsError } = await supabase
            .from("positions")
            .select("id, position_title, province, branch, unit_name, quota, requirements, details")
            .eq("period_id", period.id)
            .order("province", { ascending: true })
            .order("branch", { ascending: true })
            .order("id", { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (positionsError) throw positionsError;
          allRows.push(...((data ?? []) as Position[]));
          if (!data || data.length < pageSize) break;
        }

        if (active) {
          setPeriodTitle(period.title);
          setPositions(allRows);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Kadro verileri alınamadı.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPositions();
    return () => { active = false; };
  }, []);

  const provinces = useMemo(
    () => [...new Set(positions.map((p) => p.province).filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, "tr")),
    [positions]
  );
  const branches = useMemo(
    () => [...new Set(positions.map((p) => p.branch).filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, "tr")),
    [positions]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    return positions.filter((p) => {
      if (province && p.province !== province) return false;
      if (branch && p.branch !== branch) return false;
      if (!term) return true;
      return [p.position_title, p.province, p.branch, p.unit_name, p.requirements]
        .some((value) => value?.toLocaleLowerCase("tr-TR").includes(term));
    });
  }, [positions, province, branch, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <main className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ marginTop: 24 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Sağlık Bakanlığı · Tercih robotu</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(30px, 5vw, 44px)", letterSpacing: "-1.3px", lineHeight: 1.15, marginBottom: 8 }}>{periodTitle}</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.7, marginTop: 0 }}>Münhal kadroları il, branş ve birim bilgilerine göre inceleyin.</p>
        <Link href="/giris" className="header-cta" style={{ display: "inline-flex", marginTop: 10 }}>Giriş yap / Tercihlerimi kaydet</Link>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: 18 }}>
          <span style={{ color: "var(--muted)", fontSize: 13 }}>Bu aracı meslektaşlarınla paylaş:</span>
          <a className="text-link" href={`https://wa.me/?text=${encodeURIComponent(`${periodTitle} kadrolarını ve tercihlerini Atama Rotası üzerinden incele: https://atama-rotasi-app.ahgoral.workers.dev/rehberler/dhy-tercih`)}`} target="_blank" rel="noreferrer">WhatsApp’ta paylaş ↗</a>
          <a className="text-link" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${periodTitle} kadrolarını Atama Rotası’nda inceleyin.`)}&url=${encodeURIComponent("https://atama-rotasi-app.ahgoral.workers.dev/rehberler/dhy-tercih")}`} target="_blank" rel="noreferrer">X’te paylaş ↗</a>
        </div>
      </div>

      {loading && <div className="panel" style={{ padding: 24, marginTop: 24 }}>Kadro verileri yükleniyor…</div>}
      {error && <div className="panel" style={{ padding: 24, marginTop: 24, color: "#b42318" }}>{error}</div>}

      {!loading && !error && (
        <>
          <div className="panel" style={{ padding: 20, marginTop: 24 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end" }}>
              <label style={{ flex: "2 1 240px", display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
                Kadro veya birim ara
                <input value={search} onChange={(e) => updateFilter(setSearch, e.target.value)} placeholder="Unvan, hastane, birim..." style={{ padding: 11, border: "1px solid var(--border, #dce4dd)", borderRadius: 8, minWidth: 0 }} />
              </label>
              <label style={{ flex: "1 1 170px", display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
                İl
                <select value={province} onChange={(e) => updateFilter(setProvince, e.target.value)} style={{ padding: 11, border: "1px solid var(--border, #dce4dd)", borderRadius: 8, background: "white" }}>
                  <option value="">Tüm iller</option>
                  {provinces.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label style={{ flex: "1 1 190px", display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
                Branş
                <select value={branch} onChange={(e) => updateFilter(setBranch, e.target.value)} style={{ padding: 11, border: "1px solid var(--border, #dce4dd)", borderRadius: 8, background: "white" }}>
                  <option value="">Tüm branşlar</option>
                  {branches.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <button type="button" onClick={() => { setSearch(""); setProvince(""); setBranch(""); setPage(1); }} style={{ padding: "11px 15px", border: "1px solid var(--border, #dce4dd)", borderRadius: 8, background: "white", cursor: "pointer" }}>Temizle</button>
            </div>
            <div style={{ marginTop: 16, fontSize: 14, color: "var(--muted)" }}>
              <strong style={{ color: "var(--foreground, #17231c)" }}>{filtered.length.toLocaleString("tr-TR")}</strong> kadro bulundu · Toplam {positions.length.toLocaleString("tr-TR")} kayıt
            </div>
          </div>

          <div className="panel" style={{ marginTop: 18, overflow: "hidden" }}>
            <div className="table-scroll table-dhy" style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720, fontSize: 14 }}>
                <thead>
                  <tr style={{ background: "#f5f8f5", textAlign: "left" }}>
                    {["İl", "Branş", "Unvan", "Birim", "Münhal", "Detay"].map((heading) => <th key={heading} style={{ padding: "13px 12px", borderBottom: "1px solid #e3e9e4", whiteSpace: "nowrap" }}>{heading}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((p) => (
                    <tr key={p.id}>
                      <td style={{ padding: 12, borderBottom: "1px solid #edf0ed" }}>{p.province || "—"}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #edf0ed" }}>{p.branch || "—"}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #edf0ed", fontWeight: 600 }}>{p.position_title}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #edf0ed", maxWidth: 280 }}>{p.unit_name || "—"}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #edf0ed", textAlign: "center" }}>{p.quota}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #edf0ed" }}>
                        {p.requirements || (p.details && Object.keys(p.details).length > 0) ? (
                          <details>
                            <summary style={{ cursor: "pointer", color: "#246b45" }}>Görüntüle</summary>
                            <div style={{ minWidth: 220, maxWidth: 360, paddingTop: 8, lineHeight: 1.55 }}>
                              {p.details?.gender_restriction === "male" && (
                                <p style={{ margin: "0 0 8px", color: "#9a3412", fontWeight: 700 }}>Yalnızca erkek adaylar tercih edebilir.</p>
                              )}
                              {p.details?.asm_population_average != null && <p style={{ margin: "4px 0" }}><strong>ASM nüfus ortalaması:</strong> {Number(p.details.asm_population_average).toLocaleString("tr-TR")}</p>}
                              {p.details?.ahb_group != null && <p style={{ margin: "4px 0" }}><strong>AHB grubu:</strong> {String(p.details.ahb_group)}</p>}
                              {p.details?.contracted_asc != null && <p style={{ margin: "4px 0" }}><strong>Sözleşmeli ASÇ:</strong> {p.details.contracted_asc ? "Var" : "Yok"}</p>}
                              {p.details?.ahb_unit_type != null && <p style={{ margin: "4px 0" }}><strong>AHB birim türü:</strong> {String(p.details.ahb_unit_type)}</p>}
                              {p.requirements && <p style={{ whiteSpace: "pre-wrap", margin: "8px 0 0", color: "var(--muted)" }}>{p.requirements}</p>}
                            </div>
                          </details>
                        ) : "—"}
                      </td>
                    </tr>
                  ))}
                  {visible.length === 0 && <tr><td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>Filtrelerle eşleşen kadro bulunamadı.</td></tr>}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: 16, borderTop: "1px solid #edf0ed", fontSize: 14 }}>
              <span>Sayfa {page} / {pageCount}</span>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" disabled={page <= 1} onClick={() => setPage((v) => Math.max(1, v - 1))} style={{ padding: "8px 13px", borderRadius: 7, border: "1px solid #dce4dd", background: "white", cursor: page <= 1 ? "not-allowed" : "pointer" }}>Önceki</button>
                <button type="button" disabled={page >= pageCount} onClick={() => setPage((v) => Math.min(pageCount, v + 1))} style={{ padding: "8px 13px", borderRadius: 7, border: "1px solid #dce4dd", background: "white", cursor: page >= pageCount ? "not-allowed" : "pointer" }}>Sonraki</button>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
