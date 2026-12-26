import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Öğretmen Yer Değiştirme Analizi",
  description: "Öğretmen yer değiştirme tercih ve talep analizleri.",
};

export default function OgretmenYerDegistirmePage() {
  return (
    <main className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/" className="text-link">← Ana sayfa</Link>
      <div style={{ maxWidth: 800, marginTop: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Tercih ve talep analizi</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 42, letterSpacing: "-1.5px" }}>Öğretmen Yer Değiştirme Analizi</h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>Öğretmenlerin il içi ve iller arası yer değiştirme dönemlerinde okul tercihlerini planlamasına ve anonim talep eğilimlerini incelemesine yardımcı olacak modül.</p>
        <div className="panel" style={{ padding: 24, marginTop: 28 }}>
          <span className="status">Planlandı</span>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 19 }}>Planlanan özellikler</h2>
          <ul style={{ color: "var(--muted)", lineHeight: 2, paddingLeft: 20 }}>
            <li>Branş, görev ili ve hizmet puanına göre profil</li>
            <li>Okul ve kontenjan verilerini inceleme</li>
            <li>Sıralı okul tercih listesi oluşturma</li>
            <li>Anonim tercih yoğunluğu ve puan analizleri</li>
            <li>Tercih simülasyonu ve sonuç değerlendirmesi</li>
          </ul>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>Bu modülün tercih listesi ve analiz özellikleri, ilgili dönem verileri doğrulandıktan sonra geliştirilecektir.</p>
        </div>
      </div>
    </main>
  );
}