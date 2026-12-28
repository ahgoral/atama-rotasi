"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    let active = true;
    getSupabaseBrowserClient().then(async (supabase) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (active) setSignedIn(Boolean(user));
      supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setSignedIn(Boolean(session?.user));
      });
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <>
    <div className="top-strip"><div className="container top-strip-inner"><span>Atama ve tercih süreçlerinde güvenilir yol arkadaşınız.</span><span>Bilgilendirme platformu · <a href="/#hakkimizda">Hakkımızda</a></span></div></div>
    <header className="site-header">
      <div className="container header-main">
        <Link href="/" className="brand" aria-label="Atama Rotası ana sayfa">
          <span className="brand-mark"><svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5.5 28.4 19.6 42.5 24 28.4 28.4 24 42.5 19.6 28.4 5.5 24 19.6 19.6 24 5.5Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/><path d="m28.4 19.6-8.8 8.8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><circle cx="24" cy="24" r="3.2" fill="currentColor"/></svg></span>
          <span><span className="brand-name">atama <span>rotası</span></span><span className="brand-caption">Doğru tercih, doğru yön</span></span>
        </Link>
        <div className="header-actions">
          <Link className="header-link" href="/rehberler">Tüm Rehberler</Link>
          <Link className="header-cta" href={signedIn ? "/profil" : "/giris"}>{signedIn ? "Profilim" : "Giriş yap"}</Link>
        </div>
      </div>
      <nav className="main-nav" aria-label="Ana menü"><div className="container nav-inner">
        <Link className={pathname === "/" ? "active" : ""} href="/">Ana Sayfa</Link><Link className={pathname.startsWith("/rehberler") ? "active" : ""} href="/rehberler">Atama Rehberleri</Link><Link className={pathname === "/rehberler/saglik-bakanligi-kura" ? "active" : ""} href="/rehberler/saglik-bakanligi-kura">Sağlık Bakanlığı Kura</Link><Link className={pathname === "/rehberler/dhy-tercih" ? "active" : ""} href="/rehberler/dhy-tercih">DHY Tercih</Link><Link className={pathname === "/rehberler/kpss-tercih" ? "active" : ""} href="/rehberler/kpss-tercih">KPSS Tercih</Link><Link className={pathname === "/atama-takvimi" ? "active" : ""} href="/atama-takvimi">Atama Takvimi</Link>
      </div></nav>
    </header>
  </>;
}
