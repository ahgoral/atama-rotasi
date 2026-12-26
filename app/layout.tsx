import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Atama Rotası | Atama, Kura ve Tercih Rehberleri",
    template: "%s | Atama Rotası",
  },
  description:
    "Kamu atamaları, Sağlık Bakanlığı kuraları, DHY ve tercih süreçleri için rehberler, araçlar ve güncel bilgiler.",
  applicationName: "Atama Rotası",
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
  children: ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}