import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DHY Tercih Rehberi",
  description: "Devlet hizmeti yükümlülüğü tercih süreci ve münhal kadro rehberi.",
};

export default function DhyTercihPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 760, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Tercih rehberi</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(32px, 5vw, 48px)", letterSpacing: "-1.5px", lineHeight: 1.15 }}>DHY Tercih Rehberi</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Devlet hizmeti yükümlülüğü kapsamında yayımlanan münhal kadroları incelemek, branş ve konuma göre filtrelemek ve tercih sürecini planlamak için hazırlanıyor.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">Hazırlanıyor</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 20 }}>Planlanan araçlar</h2>
          <ul style={{ color: "var(--muted)", lineHeight: 2, paddingLeft: 20 }}>
            <li>Resmî münhal kadro listesini görüntüleme</li>
            <li>Branş, il, ilçe ve kurum bazında filtreleme</li>
            <li>Kadro detaylarını karşılaştırma</li>
            <li>Kişisel tercih listesi oluşturma</li>
            <li>Tercih sırasını düzenleme ve kaydetme</li>
          </ul>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>Tercih robotu, resmî ilan verileri temin edilip doğrulandıktan sonra kullanıma açılacaktır.</p>
        </div>
      </div>
    </main>
  );
}