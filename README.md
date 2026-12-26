# Atama Rotası

Kamu atama, kura ve tercih süreçleri için rehberler ve tercih araçları sunmayı hedefleyen web platformu.

## Teknoloji

- Next.js App Router
- TypeScript
- React
- Supabase / PostgreSQL (planlanan)
- Cloudflare Workers (yayınlama aşamasında Next.js uyumlu adaptör ile)

## Geliştirme

Node.js 22 veya uyumlu güncel LTS sürümü ve npm gerekir.

```bash
npm install
npm run dev
```

Uygulama geliştirme ortamında http://localhost:3000 adresinde açılır.

## İlk modüller

- Sağlık Bakanlığı Kura Rehberi
- DHY Tercih Rehberi
- KPSS Tercih Rehberi
- Atama Takvimi
- Öğretmen yer değiştirme tercih ve talep analizi (planlanan)

## Yol haritası

1. Temel sayfa yapısı ve tasarım
2. Rehber içerikleri ve resmî veri kaynakları
3. Supabase veritabanı ve kullanıcı hesapları
4. Tercih robotları, filtreleme ve sıralı tercih listeleri
5. Yönetim paneli
6. Cloudflare üzerinde yayınlama

Resmî duyuru, tarih veya kontenjan verileri doğrulanmadan gerçek veri gibi gösterilmez.