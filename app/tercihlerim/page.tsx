"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
  details: Record<string, unknown> | null;
};

export default function MyPreferencesPage() {
  const router = useRouter();
  const [positions, setPositions] = useState<Position[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [savedSelection, setSavedSelection] = useState<string[]>([]);
  const [branch, setBranch] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [periodId, setPeriodId] = useState("");
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("");
  const [sortBy, setSortBy] = useState<"province" | "quota_desc" | "quota_asc" | "unit">("province");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          router.replace("/giris");
          return;
        }
        const [{ data: profile, error: profileError }, { data: period, error: periodError }] = await Promise.all([
          supabase.from("candidate_profiles").select("branch, gender").eq("id", user.id).single(),
          supabase.from("appointment_periods").select("id,title").eq("appointment_type", "dhy").eq("status", "published").order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);
        if (profileError) throw profileError;
        if (periodError) throw periodError;
        if (!period) throw new Error("Şu anda yayında olan bir DHY tercih dönemi bulunmuyor.");
        // Supabase REST yanıt limiti 1.000 satır olabilir. Tüm kadroları
        // eksiksiz alabilmek için sayfalı yükleme yap.
        const pageSize = 1000;
        const allRows: Position[] = [];
        for (let offset = 0; ; offset += pageSize) {
          const { data: page, error: positionsError } = await supabase
            .from("positions")
            .select("id, position_title, province, branch, unit_name, quota, requirements, details")
            .eq("period_id", period.id)
            .eq("branch", profile.branch)
            .order("province", { ascending: true })
            .order("id", { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (positionsError) throw positionsError;
          allRows.push(...((page ?? []) as Position[]));
          if (!page || page.length < pageSize) break;
        }
        const { data: saved, error: savedError } = await supabase
          .from("candidate_preferences")
          .select("position_id, preference_order")
          .eq("candidate_id", user.id)
          .eq("period_id", period.id)
          .order("preference_order", { ascending: true });
        if (savedError) throw savedError;
        if (!active) return;
        setBranch(profile.branch);
        setGender(profile.gender);
        setPeriodId(period.id);
        setPositions(allRows);
        const savedIds = (saved ?? []).map((row) => row.position_id);
        setSelected(savedIds);
        setSavedSelection(savedIds);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Tercihler yüklenemedi.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const provinces = useMemo(() => [...new Set(positions.map((p) => p.province).filter((v): v is string => Boolean(v)))].sort((a,b)=>a.localeCompare(b,"tr")), [positions]);
  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    const filtered = positions.filter((p) => {
      if (province && p.province !== province) return false;
      if (p.details?.gender_restriction === "male" && gender !== "male") return false;
      if (!term) return true;
      return [p.position_title, p.province, p.unit_name, p.requirements].some((v) => v?.toLocaleLowerCase("tr-TR").includes(term));
    });
    return filtered.sort((a, b) => {
      if (sortBy === "quota_desc") return b.quota - a.quota || (a.province ?? "").localeCompare(b.province ?? "", "tr");
      if (sortBy === "quota_asc") return a.quota - b.quota || (a.province ?? "").localeCompare(b.province ?? "", "tr");
      if (sortBy === "unit") return (a.unit_name ?? "").localeCompare(b.unit_name ?? "", "tr");
      return (a.province ?? "").localeCompare(b.province ?? "", "tr") || a.position_title.localeCompare(b.position_title, "tr");
    });
  }, [positions, province, search, gender, sortBy]);
  const chosen = selected.map((id) => positions.find((p) => p.id === id)).filter((p): p is Position => Boolean(p));
  const isDirty = selected.length !== savedSelection.length || selected.some((id, index) => id !== savedSelection[index]);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  function add(id: string) {
    if (selected.includes(id)) return;
    if (selected.length >= 10) {
      setNotice("En fazla 10 tercih ekleyebilirsiniz.");
      return;
    }
    setSelected((prev) => [...prev, id]);
    setNotice("");
  }
  function remove(id: string) {
    setSelected((prev) => prev.filter((x) => x !== id));
    setNotice("");
  }
  function move(index: number, delta: number) {
    const next = [...selected];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSelected(next);
    setNotice("");
  }

  function clearAll() {
    if (selected.length === 0) return;
    if (!window.confirm("Tercih listenizdeki tüm kadrolar çıkarılsın mı? Kaydedilmiş listeniz, değişiklikleri kaydedene kadar korunur.")) return;
    setSelected([]);
    setNotice("");
  }


  async function save() {
    if (selected.length > 10) {
      setError("En fazla 10 tercih kaydedebilirsiniz.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const supabase = await getSupabaseBrowserClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Oturum süreniz dolmuş. Yeniden giriş yapın.");
      const { error: saveError } = await supabase.rpc("save_candidate_preferences", {
        p_period_id: periodId,
        p_position_ids: selected,
      });
      if (saveError) throw saveError;
      setSavedSelection([...selected]);
      setNotice("Tercih listeniz başarıyla kaydedildi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tercihler kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container" style={{ paddingTop: 36, paddingBottom: 80 }}>
      <Link href="/rehberler/dhy-tercih" className="text-link">← DHY kadrolarına dön</Link>
      <nav className="profile-subnav" aria-label="Profil menüsü">
        <Link href="/tercihlerim" className="active" aria-current="page">Tercihlerim <span aria-hidden="true">✓</span></Link>
        <Link href="/profil">Üyelik Bilgilerim <span aria-hidden="true">→</span></Link>
      </nav>
      <div style={{ marginTop: 22 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Aday paneli</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(30px, 5vw, 42px)", marginBottom: 8 }}>Tercihlerim</h1>
        <div className="insight-actions">
          <Link href="/talep-istatistikleri" className="insight-button"><span>Kadro talep istatistiklerini görüntüle</span><span aria-hidden="true">→</span></Link>
          <Link href="/olasilik-hesaplama" className="insight-button"><span>Kadro talep yoğunluğunu görüntüle</span><span aria-hidden="true">→</span></Link>
        </div>
        <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>Branşınız: <strong>{branch || "—"}</strong>. Kadroları seçin ve tercih sırasını belirleyin.</p>
      </div>
      {loading && <section className="panel" style={{ padding: 22, marginTop: 20 }}>Tercihler yükleniyor…</section>}
      {error && <p role="alert" style={{ color: "#b42318", background: "#fff1f0", padding: 12, borderRadius: 8 }}>{error}</p>}
      {!loading && !error && <>
        <section className="panel" style={{ padding: 20, marginTop: 20 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Tercih sıranız ({chosen.length}/10)</h2>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: -6 }}>132. dönem DHY ilanına göre en fazla 10 tercih yapabilirsiniz.</p>
          {isDirty && <p role="status" style={{ color: "#9a5b12", fontSize: 13, fontWeight: 700 }}>Kaydedilmemiş değişiklikleriniz var.</p> }
          {chosen.length === 0 && <p style={{ color: "var(--muted)" }}>Henüz tercih eklemediniz. Aşağıdaki kadrolardan seçim yapın.</p>}
          <ol style={{ paddingLeft: 24 }}>
            {chosen.map((p, index) => <li key={p.id} style={{ padding: "9px 0", borderBottom: "1px solid #edf0ed" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <span style={{ flex: "1 1 220px" }}><strong>{p.province}</strong> · {p.position_title}<br/><small style={{ color: "var(--muted)" }}>{p.unit_name} · Münhal: {p.quota}</small></span>
                <button type="button" disabled={index===0} onClick={()=>move(index,-1)} aria-label="Yukarı taşı">↑</button>
                <button type="button" disabled={index===chosen.length-1} onClick={()=>move(index,1)} aria-label="Aşağı taşı">↓</button>
                <button type="button" onClick={()=>remove(p.id)} style={{ color: "#b42318" }}>Çıkar</button>
              </div>
            </li>)}
          </ol>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <button type="button" disabled={saving || !isDirty} onClick={save} className="primary-action">{saving ? "Kaydediliyor…" : "Tercihlerimi kaydet"}</button>
            <button type="button" disabled={saving || selected.length === 0} onClick={clearAll} style={{ minHeight: 42, padding: "10px 14px", border: "1px solid #dce5df", borderRadius: 9, background: "white", color: "#9b2c2c", fontWeight: 700, cursor: "pointer" }}>Tüm tercihleri temizle</button>
          </div>
          {notice && <p style={{ color: "#246b45", fontWeight: 700 }}>{notice}</p>}
        </section>
        <section className="panel" style={{ padding: 20, marginTop: 18 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Kadro seç</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Kadro veya hastane ara" style={{ flex: "2 1 220px", padding: 11, border: "1px solid #dce4dd", borderRadius: 8 }}/>
            <select value={province} onChange={e=>setProvince(e.target.value)} style={{ flex: "1 1 150px", padding: 11, border: "1px solid #dce4dd", borderRadius: 8, background: "white" }}>
              <option value="">Tüm iller</option>{provinces.map(p=><option key={p}>{p}</option>)}
            </select>
            <select value={sortBy} onChange={e=>setSortBy(e.target.value as typeof sortBy)} aria-label="Kadroları sırala" style={{ flex: "1 1 180px", padding: 11, border: "1px solid #dce4dd", borderRadius: 8, background: "white" }}>
              <option value="province">İle göre sırala</option>
              <option value="quota_desc">Kontenjan: çoktan aza</option>
              <option value="quota_asc">Kontenjan: azdan çoğa</option>
              <option value="unit">Kuruma göre sırala</option>
            </select>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>{visible.length.toLocaleString("tr-TR")} uygun kadro listeleniyor. Toplam {positions.length.toLocaleString("tr-TR")} branş kadrosu içinden filtreleme yapılıyor.</p>
          <div className="table-scroll table-preferences" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650, fontSize: 14 }}>
              <thead><tr style={{ textAlign: "left", background: "#f5f8f5" }}>{["İl","Kadro / Unvan","Birim","Münhal",""].map(h=><th key={h} style={{ padding: 11 }}>{h}</th>)}</tr></thead>
              <tbody>{visible.map(p=><tr key={p.id}>
                <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>{p.province}</td>
                <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>{p.position_title}{p.requirements && <small style={{ display: "block", color: "var(--muted)", marginTop: 4 }}>{p.requirements}</small>}</td>
                <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>{p.unit_name}</td>
                <td style={{ padding: 10, borderTop: "1px solid #edf0ed", textAlign: "center" }}>{p.quota}</td>
                <td style={{ padding: 10, borderTop: "1px solid #edf0ed" }}>
                  <button type="button" disabled={selected.includes(p.id) || selected.length >= 10} onClick={()=>add(p.id)}>{selected.includes(p.id) ? "Eklendi" : selected.length >= 10 ? "Tercih sınırı doldu" : "Tercihe ekle"}</button>
                </td>
              </tr>)}
              {visible.length===0 && <tr><td colSpan={5} style={{ padding: 20, textAlign: "center" }}>Uygun kadro bulunamadı.</td></tr>}</tbody>
            </table>
          </div>
        </section>
      </>}
    </main>
  );
}
