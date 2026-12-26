import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kadro ve Kontenjanlar",
  description: "Kamu atamalarında yayımlanan kadro ve kontenjan bilgileri.",
};

export default function KadroKontenjanPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 800, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Veri merkezi</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 42, letterSpacing: "-1.5px" }}>Kadro ve Kontenjanlar</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Farklı kurumların atama dönemlerinde yayımladığı kadro ve kontenjanları karşılaştırmaya yönelik veri alanı.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">Hazırlanıyor</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 19 }}>Veri tablosu hazırlanıyor</h2>
          <p style={{ color: "var(--muted)", lineHeight: 1.8, fontSize: 13 }}>Kurum, unvan, branş, il, ilçe, kontenjan ve kaynak bilgileri resmî ilanlardan doğrulanarak eklenecektir.</p>
        </div>
      </div>
    </main>
  );
}