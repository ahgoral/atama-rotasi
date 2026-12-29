import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "132. Dönem DHY Duyurusu",
  description: "Sağlık Bakanlığı 132. Dönem Devlet Hizmeti Yükümlülüğü kurası için resmî duyuru ve önemli bilgiler.",
};

export default function DuyurularPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 820, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Resmî duyuru · Sağlık Bakanlığı</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(32px, 5vw, 42px)", letterSpacing: "-1.5px" }}>132. Dönem DHY Kurası</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Sağlık Bakanlığı Yönetim Hizmetleri Genel Müdürlüğünün yayımladığı ilan metni ve kura takvimine ilişkin özet bilgiler.</p>

        <section className="panel" style={{ padding: 22, marginTop: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <strong>Önemli tarihler</strong>
            <span className="status">Kura: 30 Aralık 2026</span>
          </div>
          <ul style={{ lineHeight: 1.9, paddingLeft: 20, marginBottom: 0 }}>
            <li><strong>23 Aralık 2026:</strong> Münhal kadrolar yayımlandı.</li>
            <li><strong>24–28 Aralık 2026, 18.00:</strong> Tercih başvuruları alındı.</li>
            <li><strong>30 Aralık 2026:</strong> Kura işlemi yapılacak.</li>
          </ul>
        </section>

        <section className="panel" style={{ padding: 22, marginTop: 16 }}>
          <h2 style={{ fontSize: 19, marginTop: 0 }}>İlan metnindeki temel kurallar</h2>
          <ul style={{ lineHeight: 1.8, paddingLeft: 20, marginBottom: 0 }}>
            <li>Adaylar en fazla 10 tercih yapabilir.</li>
            <li>Tercihlerin kaydedilmesinin ardından başvurunun ayrıca kesinleştirilmesi gerekir.</li>
            <li>Kesinleştirilmeyen başvurular dikkate alınmaz.</li>
            <li>Tercih bildirmeyen, kesinleştirmeyen veya tercihlerine yerleşemeyen adaylar boş kalan münhal yerlere genel kura ile yerleştirilir.</li>
            <li>Yerleştirme noter huzurunda bilgisayar ortamında yapılır.</li>
          </ul>
          <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, marginBottom: 0 }}>Bu özet bilgilendirme amaçlıdır. Başvuru ve atama işlemlerinde Bakanlığın resmî ilan metni esas alınmalıdır.</p>
        </section>

        <section className="panel" style={{ padding: 22, marginTop: 16 }}>
          <h2 style={{ fontSize: 19, marginTop: 0 }}>Atama Rotası araçları</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            <Link href="/rehberler/dhy-tercih" className="text-link">Münhal kadroları incele →</Link>
            <Link href="/giris" className="text-link">Aday hesabına giriş yap →</Link>
            <Link href="/atama-takvimi" className="text-link">Kura takvimini görüntüle →</Link>
          </div>
        </section>

        <section className="panel" style={{ padding: 22, marginTop: 16 }}>
          <h2 style={{ fontSize: 19, marginTop: 0 }}>Resmî bağlantılar</h2>
          <ul style={{ lineHeight: 2, paddingLeft: 20, marginBottom: 0 }}>
            <li><a className="text-link" href="https://yhgm.saglik.gov.tr/TR-128739/132donem-devlet-hizmeti-yukumlulugu-kurasi.html" target="_blank" rel="noreferrer">YHGM duyuru sayfası</a></li>
            <li><a className="text-link" href="https://dosyamerkez.saglik.gov.tr/Eklenti/56944/0/132-dhy-ilan-metnipdf.pdf" target="_blank" rel="noreferrer">Resmî ilan metni (PDF)</a></li>
            <li><a className="text-link" href="https://ekip.saglik.gov.tr/" target="_blank" rel="noreferrer">EKİP başvuru sistemi</a></li>
          </ul>
        </section>
      </div>
    </main>
  );
}
