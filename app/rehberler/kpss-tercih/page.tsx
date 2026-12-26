import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "KPSS Tercih Rehberi",
  description: "KPSS merkezi yerleştirme tercihleri için rehber ve araçlar.",
};

export default function KpssTercihPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 760, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Tercih rehberi</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(32px, 5vw, 48px)", letterSpacing: "-1.5px", lineHeight: 1.15 }}>KPSS Tercih Rehberi</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>KPSS merkezi yerleştirme dönemlerinde kadroları, nitelik kodlarını ve tercih koşullarını incelemeye yardımcı olacak rehber ve araçlar.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">Planlandı</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 20 }}>Planlanan özellikler</h2>
          <ul style={{ color: "var(--muted)", lineHeight: 2, paddingLeft: 20 }}>
            <li>Kurum, unvan ve öğrenim düzeyine göre filtreleme</li>
            <li>Nitelik kodlarını açıklamalarıyla görüntüleme</li>
            <li>Kontenjan ve kadro karşılaştırması</li>
            <li>Tercih listesi oluşturma</li>
          </ul>
        </div>
      </div>
    </main>
  );
}