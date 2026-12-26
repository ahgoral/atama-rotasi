import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sağlık Bakanlığı Kura Rehberi",
  description: "Sağlık Bakanlığı personel alımı kura süreçleri için rehber.",
};

export default function SaglikBakanligiKuraPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 760, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Atama rehberi</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(32px, 5vw, 48px)", letterSpacing: "-1.5px", lineHeight: 1.15 }}>Sağlık Bakanlığı Kura Rehberi</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Sağlık Bakanlığı personel alımlarında kura öncesi yayımlanan kadroları, başvuru koşullarını, kura takvimini ve sonuçları takip edebilmeniz için hazırlanan rehber.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">Hazırlanıyor</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 20 }}>Bu rehberin kapsamı</h2>
          <ul style={{ color: "var(--muted)", lineHeight: 2, paddingLeft: 20 }}>
            <li>Resmî ilan ve başvuru şartları</li>
            <li>Kura öncesi yayımlanan kadro ve kontenjanlar</li>
            <li>Kura takvimi ve başvuru adımları</li>
            <li>Kura sonuçları ve yerleşen aday listeleri</li>
            <li>Sık sorulan sorular ve süreç açıklamaları</li>
          </ul>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>İçerikler resmî kaynaklar esas alınarak hazırlanacak; henüz doğrulanmamış tarih veya kontenjan bilgisi yayımlanmayacaktır.</p>
        </div>
      </div>
    </main>
  );
}