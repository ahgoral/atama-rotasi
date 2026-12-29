"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Period = { id: string; title: string; slug: string; appointment_type: string; description: string | null; status: string; source_url: string | null };
type Position = { id: string; period_id: string; position_title: string; branch: string; province: string; unit_name: string; quota: number; requirements: string | null; details: Record<string, unknown> | null; source_reference: string | null };
type PositionForm = Omit<Position, "id" | "details"> & { id: string; details: string };
const emptyPosition: PositionForm = { id: "", period_id: "", position_title: "", branch: "", province: "", unit_name: "", quota: 1, requirements: "", details: "{}", source_reference: "" };
const fieldStyle = { width: "100%", minWidth: 0, padding: 11, border: "1px solid #dce5df", borderRadius: 8, background: "#fff", color: "#142b3b" };
const labelStyle = { display: "grid", gap: 6, color: "#344b55", fontSize: 12, fontWeight: 700 as const };

type ImportRow = { line: number; province: string; position_title: string; branch: string; unit_name: string; quota: number; requirements: string; details: Record<string, string | number | boolean>; source_reference: string; errors: string[] };

function parseImport(raw: string): ImportRow[] {
  const expectedHeaders = ["İL ADI", "UNVAN", "BRANŞ", "BİRİM ADI", "MÜNHAL SAYISI", "AÇIKLAMA"];
  const normalizeHeader = (value: string) => value.trim().replace(/\\s+/g, " ").toLocaleUpperCase("tr-TR");
  const lines = raw.split(/\\r?\\n/).map((line, index) => ({ line, number: index + 1 }))
    .filter(item => item.line.trim().length > 0);
  if (!lines.length) return [];
  const firstCells = lines[0].line.split("\\t");
  const hasHeader = firstCells.length === expectedHeaders.length
    && firstCells.every((value, index) => normalizeHeader(value) === expectedHeaders[index]);
  const dataLines = hasHeader ? lines.slice(1) : lines;
  const seen = new Set<string>();

  return dataLines.map(({ line, number }) => {
    const c = line.split("\\t");
    const province = (c[0] ?? "").trim();
    const position_title = (c[1] ?? "").trim();
    const branch = (c[2] ?? "").trim();
    const unit_name = (c[3] ?? "").trim();
    const description = (c[5] ?? "").trim();
    const quotaText = (c[4] ?? "").trim().replace(/\\./g, "").replace(",", ".");
    const quota = quotaText ? Number(quotaText) : Number.NaN;
    const details: Record<string, string | number | boolean> = {};
    const errors: string[] = [];
    if (c.length !== expectedHeaders.length) errors.push(`6 sütun bekleniyor; ${c.length} sütun bulundu`);
    if (!province) errors.push("İl eksik");
    if (!position_title) errors.push("Unvan eksik");
    if (!branch) errors.push("Branş eksik");
    if (!unit_name) errors.push("Birim adı eksik");
    if (!quotaText || !Number.isSafeInteger(quota) || quota < 0) errors.push("Münhal sayısı geçersiz");

    const population = description.match(/ASM\\s*Nüfus\\s*Ortalama\\s*:\\s*([\\d.,]+)/i);
    const group = description.match(/AHB\\s*GRUBU\\s*:\\s*([^,]+)/i);
    const asc = description.match(/SÖZLEŞMELİ\\s*ASÇ\\s*DURUMU\\s*\\(VAR\\s*\\/\\s*YOK\\)\\s*:\\s*([^,]+)/i);
    const unitType = description.match(/AHB\\s*BİRİM\\s*TÜRÜ\\s*:\\s*([^,]+)/i);
    if (population) details.asm_population_average = Number(population[1].replace(/\\./g, "").replace(",", "."));
    if (group) details.ahb_group = group[1].trim();
    if (asc) details.contracted_asc = /var/i.test(asc[1].trim());
    if (unitType) details.ahb_unit_type = unitType[1].trim();
    if (/sadece\\s+erkek/i.test(description)) details.gender_restriction = "male";

    const key = [province, position_title, branch, unit_name]
      .map(v => v.toLocaleLowerCase("tr-TR").replace(/\\s+/g, " ").trim()).join("|");
    if (province && position_title && branch && unit_name && seen.has(key)) errors.push("Dosyada mükerrer satır");
    if (province && position_title && branch && unit_name) seen.add(key);
    return { line: number, province, position_title, branch, unit_name, quota, requirements: description, details, source_reference: "", errors };
  });
}

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [periods, setPeriods] = useState<Period[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [periodId, setPeriodId] = useState("");
  const [query, setQuery] = useState("");
  const [periodForm, setPeriodForm] = useState({ id: "", title: "132. Dönem Devlet Hizmeti Yükümlülüğü Kurası", slug: "132-donem-dhy-2026", appointment_type: "dhy", description: "132. Dönem DHY münhal kadro verileri", status: "published", source_url: "https://yhgm.saglik.gov.tr/TR-128739/132donem-devlet-hizmeti-yukumlulugu-kurasi.html" });
  const [positionForm, setPositionForm] = useState<PositionForm>(emptyPosition);
  const [showPositionForm, setShowPositionForm] = useState(false);
  const [rawImport, setRawImport] = useState("");
  const [importSource, setImportSource] = useState("https://dosyamerkez.saglik.gov.tr/Eklenti/57098/0/132dhygenelmunhalxlsx.xlsx");

  const loadData = useCallback(async (supabase: Awaited<ReturnType<typeof getSupabaseBrowserClient>>) => {
    const { data: p, error: pe } = await supabase
      .from("appointment_periods")
      .select("id,title,slug,appointment_type,description,status,source_url")
      .order("created_at", { ascending: false });
    if (pe) throw pe;

    // Yönetim tablosunda da Supabase'in 1.000 satırlık varsayılan
    // yanıt sınırına takılmadan bütün kadroları yükle.
    const pageSize = 1000;
    const allRows: Position[] = [];
    for (let offset = 0; ; offset += pageSize) {
      const { data: rows, error: re } = await supabase
        .from("positions")
        .select("id,period_id,position_title,branch,province,unit_name,quota,requirements,details,source_reference")
        .order("province", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (re) throw re;
      allRows.push(...((rows ?? []) as Position[]));
      if (!rows || rows.length < pageSize) break;
    }
    setPeriods((p ?? []) as Period[]);
    setPositions(allRows);
    if (p?.length) setPeriodId(current => current || p[0].id);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) throw new Error("Yönetim paneli için giriş yapmalısınız.");
        const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
        if (roleError) throw new Error("Yönetici yetkisi doğrulanamadı. Yönetim veritabanı güncellemesini kontrol edin.");
        if (!isAdmin) throw new Error("Bu hesapta yönetici yetkisi bulunmuyor.");
        if (!active) return;
        setAuthorized(true);
        await loadData(supabase);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Yönetim paneli yüklenemedi.");
      } finally {
        if (active) { setLoading(false); }
      }
    })();
    return () => { active = false; };
  }, [loadData]);

  const activePeriod = periods.find(p => p.id === periodId);
  const publishedPeriodCount = periods.filter(p => p.status === "published" && p.appointment_type === "dhy").length;
  const periodPositions = useMemo(() => positions.filter(p => p.period_id === periodId), [positions, periodId]);
  const filteredPositions = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("tr-TR");
    if (!term) return periodPositions;
    return periodPositions.filter(p => [p.province, p.position_title, p.branch, p.unit_name].some(v => v?.toLocaleLowerCase("tr-TR").includes(term)));
  }, [periodPositions, query]);
  const dataQuality = useMemo(() => {
    const keys = new Set<string>();
    let duplicates = 0;
    for (const p of periodPositions) {
      const key = [p.province, p.position_title, p.branch, p.unit_name]
        .map(v => (v ?? "").toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim()).join("|");
      if (keys.has(key)) duplicates += 1;
      else keys.add(key);
    }
    return {
      duplicates,
      zeroQuota: periodPositions.filter(p => p.quota === 0).length,
      missingSource: periodPositions.filter(p => !p.source_reference?.trim()).length,
      missingDetails: periodPositions.filter(p => !p.requirements?.trim()).length,
    };
  }, [periodPositions]);
  const parsedImport = useMemo(() => parseImport(rawImport), [rawImport]);
  const validImport = parsedImport.filter(r => r.errors.length === 0);
  const invalidImport = parsedImport.length - validImport.length;
  const importSourceValid = /^https?:\/\/[^\s]+$/i.test(importSource.trim());
  const importTooLarge = parsedImport.length > 5000;
  const importQuotaTotal = validImport.reduce((total, row) => total + row.quota, 0);
  const existingImportKeys = useMemo(() => new Set(periodPositions.map(p =>
    [p.province, p.position_title, p.branch, p.unit_name]
      .map(v => (v ?? "").toLocaleLowerCase("tr-TR").replace(/\\s+/g, " ").trim()).join("|")
  )), [periodPositions]);
  const importExistingCount = validImport.filter(r =>
    existingImportKeys.has([r.province, r.position_title, r.branch, r.unit_name]
      .map(v => v.toLocaleLowerCase("tr-TR").replace(/\\s+/g, " ").trim()).join("|"))
  ).length;

  async function refresh() {
    const supabase = await getSupabaseBrowserClient();
    await loadData(supabase);
  }
  async function savePeriod(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(periodForm.slug)) throw new Error("Dönem kodu yalnızca küçük harf, rakam ve tire içermelidir.");
      if (!["draft", "published", "closed"].includes(periodForm.status)) throw new Error("Geçersiz dönem durumu.");
      if (periodForm.status === "published" && !periodForm.source_url.trim()) throw new Error("Yayına alınan dönem için resmî kaynak adresi zorunludur.");
      if (periodForm.source_url.trim()) {
        try { const url = new URL(periodForm.source_url); if (!["http:", "https:"].includes(url.protocol)) throw new Error(); }
        catch { throw new Error("Resmî kaynak adresi geçerli bir HTTP/HTTPS URL olmalıdır."); }
      }
      const supabase = await getSupabaseBrowserClient();
      const { error: rpcError } = await supabase.rpc("admin_upsert_period", {
        p_id: periodForm.id || null, p_institution_slug: "saglik-bakanligi", p_title: periodForm.title,
        p_slug: periodForm.slug, p_appointment_type: periodForm.appointment_type, p_description: periodForm.description,
        p_status: periodForm.status, p_source_url: periodForm.source_url,
      });
      if (rpcError) throw rpcError;
      await refresh(); setNotice("Atama dönemi kaydedildi.");
      setPeriodForm({ id: "", title: "", slug: "", appointment_type: "dhy", description: "", status: "draft", source_url: "" });
    } catch (e) { setError(e instanceof Error ? e.message : "Dönem kaydedilemedi."); }
    finally { setSaving(false); }
  }
  function editPeriod(p: Period) {
    setPeriodForm({ id: p.id, title: p.title, slug: p.slug, appointment_type: p.appointment_type, description: p.description ?? "", status: p.status, source_url: p.source_url ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function savePosition(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      let details: Record<string, unknown>;
      try { details = JSON.parse(positionForm.details || "{}"); if (!details || Array.isArray(details) || typeof details !== "object") throw new Error(); }
      catch { throw new Error("Detay alanı geçerli bir JSON nesnesi olmalıdır."); }
      const supabase = await getSupabaseBrowserClient();
      const { error: rpcError } = await supabase.rpc("admin_upsert_position", {
        p_id: positionForm.id || null, p_period_id: positionForm.period_id, p_position_title: positionForm.position_title,
        p_branch: positionForm.branch, p_province: positionForm.province, p_unit_name: positionForm.unit_name,
        p_quota: Number(positionForm.quota), p_requirements: positionForm.requirements, p_details: details,
        p_source_reference: positionForm.source_reference,
      });
      if (rpcError) throw rpcError;
      await refresh(); setShowPositionForm(false); setPositionForm({ ...emptyPosition, period_id: periodId });
      setNotice("Kadro kaydedildi.");
    } catch (e) { setError(e instanceof Error ? e.message : "Kadro kaydedilemedi."); }
    finally { setSaving(false); }
  }
  function editPosition(p: Position) {
    setPositionForm({ ...p, id: p.id, details: JSON.stringify(p.details ?? {}, null, 2) });
    setShowPositionForm(true);
    document.getElementById("position-editor")?.scrollIntoView({ behavior: "smooth" });
  }
  async function deletePosition(p: Position) {
    if (!window.confirm(`“${p.unit_name}” kadrosunu silmek istediğinize emin misiniz? Kayıtlı aday tercihi varsa silme işlemi engellenir.`)) return;
    setError(""); setNotice("");
    try {
      const supabase = await getSupabaseBrowserClient();
      const { error: rpcError } = await supabase.rpc("admin_delete_position", { p_id: p.id });
      if (rpcError) throw rpcError;
      await refresh(); setNotice("Kadro silindi.");
    } catch (e) { setError(e instanceof Error ? e.message : "Kadro silinemedi."); }
  }
  async function importRows() {
    if (!periodId || validImport.length === 0 || invalidImport > 0 || importTooLarge || !importSourceValid) return;
    if (!window.confirm(`${validImport.length} satır seçili döneme aktarılacak. Aynı il, unvan, branş ve birim kombinasyonundaki mevcut kayıtlar atlanacak; mevcut kadrolar silinmeyecek. Devam edilsin mi?`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = await getSupabaseBrowserClient();
      const payload = validImport.map(r => ({ ...r, source_reference: importSource }));
      const { data, error: rpcError } = await supabase.rpc("admin_import_positions", { p_period_id: periodId, p_rows: payload });
      if (rpcError) throw rpcError;
      await refresh();
      const result = Array.isArray(data) ? data[0] : data;
      setNotice(`Aktarım tamamlandı: ${result?.inserted_count ?? 0} yeni kayıt, ${result?.skipped_count ?? 0} mevcut kayıt atlandı.`);
      setRawImport("");
    } catch (e) { setError(e instanceof Error ? e.message : "Aktarım tamamlanamadı."); }
    finally { setSaving(false); }
  }

  if (loading) return <main className="container" style={{ padding: 40 }}>Yönetim paneli kontrol ediliyor…</main>;
  if (!authorized) return <main className="container" style={{ maxWidth: 650, paddingTop: 50, paddingBottom: 80 }}><Link href="/" className="text-link">← Ana sayfa</Link><section className="panel" style={{ padding: 24, marginTop: 20 }}><h1>Yönetim paneli</h1><p role="alert" style={{ color: "#b42318" }}>{error || "Erişim reddedildi."}</p><Link href="/giris" className="text-link">Giriş sayfasına git →</Link></section></main>;

  return <main className="container admin-page" style={{ paddingTop: 34, paddingBottom: 80 }}>
    <Link href="/" className="text-link">← Ana sayfa</Link>
    <div style={{ margin: "22px 0" }}><span className="eyebrow"><span className="eyebrow-dot"/> Yalnızca yetkili kullanıcılar</span><h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(30px, 5vw, 40px)", margin: "12px 0 5px" }}>DHY Yönetim Paneli</h1><p style={{ color: "var(--muted)", margin: 0 }}>Atama dönemlerini, münhal kadroları ve resmî veri aktarımını yönetin.</p></div>
    {error && <p role="alert" className="admin-alert">{error}</p>}
    {notice && <p role="status" className="admin-notice">{notice}</p>}
    <section className="admin-stats">
      <div className="panel"><small>Atama dönemleri</small><strong>{periods.length}</strong><small>Yayındaki DHY dönemi: {publishedPeriodCount}</small></div>
      <div className="panel"><small>Toplam kadro</small><strong>{positions.length.toLocaleString("tr-TR")}</strong></div>
      <div className="panel"><small>Seçili dönem kadrosu</small><strong>{periodPositions.length.toLocaleString("tr-TR")}</strong></div>
    </section>
    {publishedPeriodCount>1&&<p role="alert" className="admin-alert">Birden fazla DHY dönemi yayında. Aday ekranları en son oluşturulan yayındaki dönemi gösterir. Eski dönemi kapatın.</p>}
    {activePeriod&&<section className="admin-stats" aria-label="Seçili dönem veri kontrolü">
      <div className="panel"><small>Mükerrer kayıt şüphesi</small><strong>{dataQuality.duplicates.toLocaleString("tr-TR")}</strong></div>
      <div className="panel"><small>Sıfır kontenjanlı kayıt</small><strong>{dataQuality.zeroQuota.toLocaleString("tr-TR")}</strong></div>
      <div className="panel"><small>Kaynak referansı eksik</small><strong>{dataQuality.missingSource.toLocaleString("tr-TR")}</strong></div>
    </section>
    }

    <section className="panel admin-section">
      <div className="admin-section-head"><div><h2>Dönem yönetimi</h2><p>DHY ilan dönemini oluşturun, düzenleyin veya yayın durumunu değiştirin.</p></div></div>
      <form onSubmit={savePeriod} className="admin-form-grid">
        <label style={labelStyle}>Dönem adı<input required value={periodForm.title} onChange={e=>setPeriodForm({...periodForm,title:e.target.value})} style={fieldStyle}/></label>
        <label style={labelStyle}>Dönem kodu<input required value={periodForm.slug} onChange={e=>setPeriodForm({...periodForm,slug:e.target.value})} readOnly={Boolean(periodForm.id)} style={{...fieldStyle,background:periodForm.id?"#f5f7f5":"#fff"}}/></label>
        <label style={labelStyle}>Durum<select value={periodForm.status} onChange={e=>setPeriodForm({...periodForm,status:e.target.value})} style={fieldStyle}><option value="draft">Taslak</option><option value="published">Yayında</option><option value="closed">Kapalı</option></select></label>
        <label style={labelStyle}>Kurum<input value="Sağlık Bakanlığı" readOnly style={{...fieldStyle,background:"#f5f7f5"}}/></label>
        <label style={{...labelStyle,gridColumn:"1 / -1"}}>Resmî kaynak URL<input value={periodForm.source_url} onChange={e=>setPeriodForm({...periodForm,source_url:e.target.value})} style={fieldStyle}/></label>
        <label style={{...labelStyle,gridColumn:"1 / -1"}}>Açıklama<textarea value={periodForm.description} onChange={e=>setPeriodForm({...periodForm,description:e.target.value})} rows={2} style={fieldStyle}/></label>
        <div className="admin-form-actions"><button className="primary-action" disabled={saving}>{saving?"Kaydediliyor…":periodForm.id?"Dönemi güncelle":"Dönem oluştur"}</button>{periodForm.id&&<button type="button" className="admin-secondary" onClick={()=>setPeriodForm({id:"",title:"",slug:"",appointment_type:"dhy",description:"",status:"draft",source_url:""})}>Yeni dönem formu</button>}</div>
      </form>
      <div className="admin-period-list">{periods.map(p=><div key={p.id}><span><strong>{p.title}</strong><small>{p.slug} · {p.status}</small></span><button type="button" className="admin-secondary" onClick={()=>editPeriod(p)}>Düzenle</button></div>)}</div>
    </section>

    <section className="panel admin-section">
      <div className="admin-section-head"><div><h2>Münhal kadro yönetimi</h2><p>Kadro ekleyin, bilgilerini güncelleyin veya güvenli biçimde silin.</p></div><button type="button" className="primary-action" onClick={()=>{setPositionForm({...emptyPosition,period_id:periodId});setShowPositionForm(true);}}>+ Kadro ekle</button></div>
      <label style={{...labelStyle,maxWidth:500}}>Yönetilecek dönem<select value={periodId} onChange={e=>setPeriodId(e.target.value)} style={fieldStyle}>{periods.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
      {activePeriod&&<p className="admin-hint">Seçili dönem: <strong>{activePeriod.title}</strong></p>}
      {showPositionForm&&<form id="position-editor" onSubmit={savePosition} className="admin-editor">
        <h3>{positionForm.id?"Kadro bilgilerini düzenle":"Yeni kadro ekle"}</h3>
        <div className="admin-form-grid">
          <label style={labelStyle}>Unvan<input required value={positionForm.position_title} onChange={e=>setPositionForm({...positionForm,position_title:e.target.value})} style={fieldStyle}/></label>
          <label style={labelStyle}>Branş<input required value={positionForm.branch} onChange={e=>setPositionForm({...positionForm,branch:e.target.value})} style={fieldStyle}/></label>
          <label style={labelStyle}>İl<input required value={positionForm.province} onChange={e=>setPositionForm({...positionForm,province:e.target.value})} style={fieldStyle}/></label>
          <label style={labelStyle}>Münhal sayısı<input required min="0" type="number" value={positionForm.quota} onChange={e=>setPositionForm({...positionForm,quota:Number(e.target.value)})} style={fieldStyle}/></label>
          <label style={{...labelStyle,gridColumn:"1 / -1"}}>Birim adı<input required value={positionForm.unit_name} onChange={e=>setPositionForm({...positionForm,unit_name:e.target.value})} style={fieldStyle}/></label>
          <label style={{...labelStyle,gridColumn:"1 / -1"}}>Açıklama / şartlar<textarea value={positionForm.requirements??""} onChange={e=>setPositionForm({...positionForm,requirements:e.target.value})} rows={2} style={fieldStyle}/></label>
          <label style={{...labelStyle,gridColumn:"1 / -1"}}>Detaylar (JSON)<textarea value={positionForm.details} onChange={e=>setPositionForm({...positionForm,details:e.target.value})} rows={3} style={{...fieldStyle,fontFamily:"monospace"}}/></label>
          <label style={{...labelStyle,gridColumn:"1 / -1"}}>Kaynak referansı<input value={positionForm.source_reference??""} onChange={e=>setPositionForm({...positionForm,source_reference:e.target.value})} style={fieldStyle}/></label>
        </div>
        <div className="admin-form-actions"><button className="primary-action" disabled={saving}>{saving?"Kaydediliyor…":"Kaydet"}</button><button type="button" className="admin-secondary" onClick={()=>setShowPositionForm(false)}>Vazgeç</button></div>
      </form>}
      <div className="admin-position-tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="İl, branş, unvan veya birim ara" style={{...fieldStyle,maxWidth:420}}/><span>{filteredPositions.length.toLocaleString("tr-TR")} kadro</span></div>
      <div className="table-scroll admin-table"><table><thead><tr><th>İl</th><th>Branş / Unvan</th><th>Birim adı</th><th>Münhal</th><th>İşlem</th></tr></thead><tbody>{filteredPositions.map(p=><tr key={p.id}><td>{p.province}</td><td>{p.branch}<small>{p.position_title}</small></td><td>{p.unit_name}</td><td>{p.quota}</td><td><div className="admin-row-actions"><button type="button" className="admin-secondary" onClick={()=>editPosition(p)}>Düzenle</button><button type="button" className="admin-danger" onClick={()=>void deletePosition(p)}>Sil</button></div></td></tr>)}{filteredPositions.length===0&&<tr><td colSpan={5}>Kayıt bulunamadı.</td></tr>}</tbody></table></div>
    </section>

    <section className="panel admin-section">
      <div className="admin-section-head"><div><h2>Excel'den kadro aktarımı</h2><p>Bakanlığın Excel dosyasındaki altı sütunu, başlık satırı dâhil veya hariç olacak şekilde kopyalayıp yapıştırın. Aktarım öncesinde tüm satırlar doğrulanır.</p></div></div>
      <label style={{...labelStyle,maxWidth:650}}>Veri kaynağı<input value={importSource} onChange={e=>setImportSource(e.target.value)} style={fieldStyle}/></label>
      <label style={{...labelStyle,marginTop:14}}>Excel satırları (sekme ayrımlı)<textarea rows={8} value={rawImport} onChange={e=>setRawImport(e.target.value)} placeholder="İL ADI | UNVAN | BRANŞ | BİRİM ADI | MÜNHAL SAYISI | AÇIKLAMA" style={{...fieldStyle,fontFamily:"monospace"}}/></label>
      <div className="admin-import-summary"><span>Okunan: <strong>{parsedImport.length}</strong></span><span>Geçerli: <strong>{validImport.length}</strong></span><span>Hatalı: <strong>{invalidImport}</strong></span><span>Toplam münhal: <strong>{importQuotaTotal.toLocaleString("tr-TR")}</strong></span><span>Mevcut kayıt: <strong>{importExistingCount}</strong></span></div>
      {!importSourceValid&&<p className="admin-alert">Kaynak adresi http:// veya https:// ile başlayan geçerli bir URL olmalıdır.</p>}
      {importTooLarge&&<p className="admin-alert">Tek aktarımda en fazla 5.000 satır kabul edilir. Dosyayı parçalara ayırın.</p>}
      {invalidImport>0&&<div className="admin-alert"><strong>Satır kontrolü:</strong><ul style={{margin:"8px 0 0",paddingLeft:20}}>{parsedImport.filter(r=>r.errors.length>0).slice(0,8).map(r=><li key={r.line}>Satır {r.line}: {r.errors.join(", ")}</li>)}</ul>{invalidImport>8&&<small>İlk 8 hatalı satır gösteriliyor.</small>}</div>}
      {validImport.length>0&&<div className="table-scroll admin-table"><table><thead><tr><th>İl</th><th>Unvan</th><th>Branş</th><th>Birim adı</th><th>Münhal</th></tr></thead><tbody>{validImport.slice(0,6).map((r,i)=><tr key={r.line}><td>{r.province}</td><td>{r.position_title}</td><td>{r.branch}</td><td>{r.unit_name}</td><td>{r.quota}</td></tr>)}</tbody></table>{validImport.length>6&&<p className="admin-hint">İlk 6 satır gösteriliyor.</p>}</div>}
      {invalidImport>0&&<p className="admin-hint">Hatalı veya aynı dosyada tekrarlanan satırlar düzeltilmeden aktarım yapılamaz.</p>}
      <p className="admin-hint">Mevcut kadrolar silinmez. Aynı dönem, il, unvan, branş ve birim adı eşleşen kayıtlar atlanır. Aktarım en fazla 5.000 satırdır.</p>
      <button type="button" className="primary-action" disabled={saving||validImport.length===0||invalidImport>0||importTooLarge||!importSourceValid||!periodId} onClick={()=>void importRows()}>{saving?"Aktarılıyor…":`${validImport.length} kadroyu seçili döneme aktar`}</button>
    </section>
    <p className="admin-hint">Yönetim işlemleri veritabanında ayrıca yönetici yetkisiyle doğrulanır. Arayüzdeki erişim kontrolü tek başına güvenlik katmanı değildir.</p>
  </main>;
}
