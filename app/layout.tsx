import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Atama Rotası | Atama, Kura ve Tercih Rehberleri",
    template: "%s | Atama Rotası",
  },
  description:
    "Kamu atamaları, Sağlık Bakanlığı kuraları, DHY ve tercih süreçleri için rehberler, araçlar ve güncel bilgiler.",
  applicationName: "Atama Rotası",
  metadataBase: new URL("https://atama-rotasi.pages.dev"),
  openGraph: {
    title: "Atama Rotası",
    description: "Atama ve tercih süreçlerinde yol arkadaşınız.",
    type: "website",
    locale: "tr_TR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}