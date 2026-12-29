"use client";

import { useMemo, useState } from "react";

type ParsedRow = {
  province: string;
  positionTitle: string;
  branch: string;
  unitName: string;
  quota: number;
  requirements: string;
  details: Record<string, string | number | boolean | null>;
};

function sqlText(value: string): string {
  return value.trim() ? "'" + value.trim().replace(/'/g, "''") + "'" : "NULL";
}

function slugify(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseDetails(description: string): Record<string, string | number | boolean | null> {
  const details: Record<string, string | number | boolean | null> = {};
  const population = description.match(/ASM\s*Nüfus\s*Ortalama\s*:\s*([\d.,]+)/i);
  const group = description.match(/AHB\s*GRUBU\s*:\s*([^,]+)/i);
  const asc = description.match(/SÖZLEŞMELİ\s*ASÇ\s*DURUMU\s*\(VAR\s*\/\s*YOK\)\s*:\s*([^,]+)/i);
  const unitType = description.match(/AHB\s*BİRİM\s*TÜRÜ\s*:\s*([^,]+)/i);
  if (population) details.asm_population_average = Number(population[1].replace(/\./g, "").replace(",", "."));
  if (group) details.ahb_group = group[1].trim();
  if (asc) details.contracted_asc = /var/i.test(asc[1].trim());
  if (unitType) details.ahb_unit_type = unitType[1].trim();
  if (/sadece\s erkek/i.test(description)) details.gender_restriction = "male";
  return details;
}

function parseRows(raw: string): ParsedRow[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const cells = line.split("\t");
      const description = (cells[5] ?? "").trim();
      const quotaText = (cells[4] ?? "").trim().replace(/\./g, "").replace(",", ".");
      return {
        province: (cells[0] ?? "").trim(),
        positionTitle: (cells[1] ?? "").trim(),
        branch: (cells[2] ?? "").trim(),
        unitName: (cells[3] ?? "").trim(),
        quota: Number(quotaText),
        requirements: description,
        details: parseDetails(description),
      };
    })
    .filter((row) => row.province && row.positionTitle && row.unitName && Number.isFinite(row.quota));
}

export default function VeriAktarPage() {
  const [periodTitle, setPeriodTitle] = useState("132. Dönem Devlet Hizmeti Yükümlülüğü Kurası");
  const [periodSlug, setPeriodSlug] = useState("132-donem-dhy-2026");
  const [sourceUrl, setSourceUrl] = useState("https://yhgm.saglik.gov.tr/TR-128739/132donem-devlet-hizmeti-yukumlulugu-kurasi.html");
  const [raw, setRaw] = useState("");
  const [message, setMessage] = useState("");

  const rows = useMemo(() => parseRows(raw), [raw]);
  const sql = useMemo(() => {
    if (!periodTitle.trim() || !periodSlug.trim() || rows.length === 0) return "";
    const values = rows.map((row) => {
      const details = Object.keys(row.details).length ? "'" + JSON.stringify(row.details).replace(/'/g, "''") + "'::jsonb" : "'{}'::jsonb";
      return "(v_period_id, " + [
        sqlText(row.positionTitle),
        sqlText(row.branch),
        sqlText(row.province),
        sqlText(row.unitName),
        String(row.quota),
        sqlText(row.requirements),
        details,
        sqlText(sourceUrl),
      ].join(", ") + ")";
    }).join(",\n");

    return `DO $import$
DECLARE
  v_period_id uuid;
BEGIN
  INSERT INTO public.appointment_periods (
    institution_id, title, slug, appointment_type, description, status, source_url
  )
  SELECT id, ${sqlText(periodTitle)}, ${sqlText(periodSlug)}, 'dhy',
         '132. Dönem DHY münhal kadro verileri', 'published', ${sqlText(sourceUrl)}
  FROM public.institutions
  WHERE slug = 'saglik-bakanligi'
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    source_url = EXCLUDED.source_url
  RETURNING id INTO v_period_id;

  DELETE FROM public.positions WHERE period_id = v_period_id;

  INSERT INTO public.positions (
    period_id, position_title, branch, province, unit_name, quota,
    requirements, details, source_reference
  )
  VALUES
${values};
END
$import$;`;
  }, [periodTitle, periodSlug, sourceUrl, rows]);

  async function copySql() {
    try {
      await navigator.clipboard.writeText(sql);
      setMessage("SQL kodu kopyalandı.");
    } catch {
      setMessage("Kopyalama başarısız. SQL alanındaki kodu elle kopyalayın.");
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: "40px auto", padding: "0 20px", fontFamily: "Arial, sans-serif", color: "#17231c" }}>
      <p><a href="/">← Ana sayfa</a></p>
      <h1>Atama Rotası · DHY veri aktarımı</h1>
      <p>Excel'deki satırları başlık hariç seçip kopyalayın ve aşağıdaki alana yapıştırın. Sütunlar sekmeyle ayrılmış olmalıdır.</p>
      <label style={{ display: "block", marginTop: 18 }}>Atama dönemi</label>
      <input value={periodTitle} onChange={(e) => setPeriodTitle(e.target.value)} style={{ width: "100%", padding: 10, marginTop: 6 }} />
      <label style={{ display: "block", marginTop: 14 }}>Dönem kodu</label>
      <input value={periodSlug} onChange={(e) => setPeriodSlug(e.target.value)} onBlur={() => setPeriodSlug(slugify(periodSlug))} style={{ width: "100%", padding: 10, marginTop: 6 }} />
      <label style={{ display: "block", marginTop: 14 }}>Resmî kaynak bağlantısı</label>
      <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} style={{ width: "100%", padding: 10, marginTop: 6 }} />
      <label style={{ display: "block", marginTop: 14 }}>Excel satırları (başlık hariç)</label>
      <textarea value={raw} onChange={(e) => { setRaw(e.target.value); setMessage(""); }} placeholder="Excel'den satırları kopyalayıp buraya yapıştırın..." rows={12} style={{ width: "100%", padding: 10, marginTop: 6, fontFamily: "monospace" }} />
      <p><strong>Okunan kayıt:</strong> {rows.length} <span style={{ color: "#66736b" }}>· Geçersiz/eksik satırlar aktarım dışında kalır.</span></p>
      {rows.length > 0 && (
        <div className="table-scroll" style={{ overflowX: "auto", margin: "16px 0" }}>
          <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 13 }}>
            <thead><tr>{["İl", "Unvan", "Branş", "Birim", "Münhal"].map((h) => <th key={h} style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ccd5ce" }}>{h}</th>)}</tr></thead>
            <tbody>{rows.slice(0, 8).map((r, i) => <tr key={i}>{[r.province, r.positionTitle, r.branch, r.unitName, r.quota].map((v, j) => <td key={j} style={{ padding: 8, borderBottom: "1px solid #e5eae6" }}>{v}</td>)}</tr>)}</tbody>
          </table>
          {rows.length > 8 && <p>İlk 8 kayıt gösteriliyor.</p>}
        </div>
      )}
      <button type="button" disabled={!sql} onClick={copySql} style={{ padding: "11px 18px", background: sql ? "#246b45" : "#9aa59d", color: "white", border: 0, borderRadius: 6, cursor: sql ? "pointer" : "not-allowed" }}>SQL kodunu kopyala</button>
      {message && <p role="status">{message}</p>}
      <p style={{ marginTop: 18, color: "#66736b", fontSize: 13 }}>Bu araç veritabanına doğrudan yazmaz. Oluşturulan SQL kodunu Supabase SQL Editor'de çalıştırarak aktarımı tamamlarsınız.</p>
    </main>
  );
}
