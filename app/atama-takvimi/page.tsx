import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "132. Dönem DHY Atama Takvimi",
  description: "Sağlık Bakanlığı 132. Dönem Devlet Hizmeti Yükümlülüğü kura takvimi ve resmî kaynakları.",
};

const events = [
  {
    date: "27–30 Kasım 2026",
    title: "Mazeret ön başvuruları",
    description: "Eş ve sağlık mazereti kurası için EKİP üzerinden ön başvuru dönemi.",
    status: "Tamamlandı",
  },
  {
    date: "23 Aralık 2026",
    title: "Münhal kadroların ilanı",
    description: "Mazeret kurası kabul edilen adaylara ait ve genel kuraya ait münhal yerler yayımlandı.",
    status: "Tamamlandı",
  },
  {
    date: "24–28 Aralık 2026 · 18.00",
    title: "Tercih başvuruları",
    description: "Tüm adaylar için EKİP üzerinden tercih başvuruları alındı. Başvurunun kaydedilmesi ve kesinleştirilmesi gerekiyordu.",
    status: "Tamamlandı",
  },
  {
    date: "30 Aralık 2026",
    title: "132. Dönem DHY kurası",
    description: "Yerleştirme işlemleri noter huzurunda bilgisayar ortamında yapılacak. Kura yeri ve saati YHGM tarafından duyurulacak.",
    status: "Yaklaşıyor",
  },
];

export default function AtamaTakvimiPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 800, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Sağlık Bakanlığı · DHY</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(32px, 5vw, 42px)", letterSpacing: "-1.5px" }}>132. Dönem DHY Takvimi</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>
          Aşağıdaki tarihler Sağlık Bakanlığının yayımladığı 132. Dönem DHY kura ilan metninden alınmıştır.
          Değişiklikler için her zaman resmî duyuruyu esas alın.
        </p>
        <section className="panel" style={{ padding: 22, marginTop: 24 }}>
          <div style={{ display: "grid", gap: 0 }}>
            {events.map((event, index) => (
              <div key={event.title} style={{ display: "grid", gridTemplateColumns: "minmax(145px, 190px) 1fr", gap: 16, padding: "18px 0", borderBottom: index === events.length - 1 ? 0 : "1px solid #edf0ed" }}>
                <div>
                  <strong style={{ color: "#244d3c" }}>{event.date}</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{event.status}</div>
                </div>
                <div>
                  <h2 style={{ fontSize: 17, margin: "0 0 6px" }}>{event.title}</h2>
                  <p style={{ color: "var(--muted)", lineHeight: 1.65, margin: 0, fontSize: 14 }}>{event.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel" style={{ padding: 22, marginTop: 18 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Resmî kaynaklar</h2>
          <ul style={{ lineHeight: 2, paddingLeft: 20, marginBottom: 0 }}>
            <li><a className="text-link" href="https://yhgm.saglik.gov.tr/TR-128739/132donem-devlet-hizmeti-yukumlulugu-kurasi.html" target="_blank" rel="noreferrer">Sağlık Bakanlığı 132. Dönem DHY duyurusu</a></li>
            <li><a className="text-link" href="https://dosyamerkez.saglik.gov.tr/Eklenti/56944/0/132-dhy-ilan-metnipdf.pdf" target="_blank" rel="noreferrer">132. Dönem DHY resmî ilan metni (PDF)</a></li>
            <li><a className="text-link" href="https://ekip.saglik.gov.tr/" target="_blank" rel="noreferrer">EKİP başvuru sistemi</a></li>
          </ul>
        </section>
      </div>
    </main>
  );
}
