import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Duyurular",
  description: "Atama ve tercih süreçlerine ilişkin resmî duyurular.",
};

export default function DuyurularPage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 800, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Duyuru merkezi</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 42, letterSpacing: "-1.5px" }}>Güncel Duyurular</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Atama, kura ve tercih süreçleriyle ilgili resmî kurum duyuruları burada listelenecektir.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">İçerik bekleniyor</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 19 }}>Henüz yayımlanmış duyuru yok</h2>
          <p style={{ color: "var(--muted)", lineHeight: 1.8, fontSize: 13 }}>Doğrulanmış resmî duyurular yayımlandıkça kaynak bağlantıları ve yayın tarihleriyle birlikte eklenecektir.</p>
        </div>
      </div>
    </main>
  );
}