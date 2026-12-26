import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Atama Takvimi",
  description: "Kamu atama ve tercih süreçlerine ilişkin tarih takibi.",
};

export default function AtamaTakvimiPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 760, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Takvim</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 42, letterSpacing: "-1.5px" }}>Atama Takvimi</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Kamu kurumlarının atama, kura, başvuru ve tercih dönemlerine ilişkin önemli tarihleri tek yerde takip edebileceğiniz takvim alanı.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">Hazırlanıyor</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 20 }}>Takvim yakında burada</h2>
          <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Yalnızca kurumların resmî duyurularıyla doğrulanmış tarihler yayımlanacaktır. Henüz ilan edilmemiş tarihler tahmin olarak gösterilmeyecektir.</p>
        </div>
      </div>
    </main>
  );
}