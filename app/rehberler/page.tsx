import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Atama Rehberleri",
  description: "Kamu atamaları ve tercih süreçleri için rehberler.",
};

const guides = [
  { title: "Sağlık Bakanlığı Kura Rehberi", description: "Kura takvimi, başvuru şartları, kadrolar ve sonuç süreçleri.", href: "/rehberler/saglik-bakanligi-kura", label: "Hazırlanıyor" },
  { title: "DHY Tercih Rehberi", description: "Münhal kadrolar, branş filtreleri ve tercih planlama.", href: "/rehberler/dhy-tercih", label: "Hazırlanıyor" },
  { title: "KPSS Tercih Rehberi", description: "Merkezi yerleştirme kadroları ve nitelik kodları.", href: "/rehberler/kpss-tercih", label: "Planlandı" },
];

export default function GuidesPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <span className="eyebrow"><span className="eyebrow-dot" /> Bilgi merkezi</span>
      <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 42, letterSpacing: "-1.5px" }}>Atama Rehberleri</h1>
      <p style={{ color: "var(--muted)", maxWidth: 650, lineHeight: 1.7 }}>Atama ve tercih süreçlerine özel hazırlanan rehberleri tek noktadan inceleyin.</p>
      <div className="tools-grid" style={{ marginTop: 28 }}>
        {guides.map((guide) => <Link href={guide.href} className="tool-card" key={guide.href}><div className="tool-top"><span className="tool-icon">▤</span><span className="status">{guide.label}</span></div><h3>{guide.title}</h3><p>{guide.description}</p><div className="tool-bottom"><span>Rehberi aç</span><span>→</span></div></Link>)}
      </div>
      <div style={{ marginTop: 32 }}><Link href="/" className="text-link">← Ana sayfaya dön</Link></div>
    </main>
  );
}