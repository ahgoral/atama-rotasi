import Link from "next/link";

function CompassMark() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 5.5 28.4 19.6 42.5 24 28.4 28.4 24 42.5 19.6 28.4 5.5 24 19.6 19.6 24 5.5Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
      <path d="m28.4 19.6-8.8 8.8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="24" cy="24" r="3.2" fill="currentColor"/>
    </svg>
  );
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8"/><path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
}

const tools = [
  {
    icon: "⚕",
    status: "Hazırlanıyor",
    title: "Sağlık Bakanlığı Kura Rehberi",
    description: "Kura takvimi, başvuru şartları, kadrolar ve sonuç süreçleri hakkında rehber.",
    href: "/rehberler/saglik-bakanligi-kura",
  },
  {
    icon: "＋",
    status: "Hazırlanıyor",
    title: "DHY Tercih Robotu",
    description: "Münhal kadroları inceleyin, branş ve konuma göre filtreleyin, tercihlerinizi planlayın.",
    href: "/rehberler/dhy-tercih",
  },
  {
    icon: "▤",
    status: "Planlandı",
    title: "KPSS Tercih Robotu",
    description: "Kadro, nitelik kodu, kurum ve puan bilgileriyle tercih seçeneklerini değerlendirin.",
    href: "/rehberler/kpss-tercih",
  },
];

const quickLinks = [
  { icon: "◷", title: "Atama Takvimi", detail: "Önemli tarihleri takip edin", href: "/atama-takvimi" },
  { icon: "▦", title: "Kadro ve Kontenjanlar", detail: "Yayınlanan kadroları inceleyin", href: "/kadro-kontenjan" },
  { icon: "⌕", title: "Tercih Rehberleri", detail: "Başvuru ve tercih süreçleri", href: "/rehberler" },
  { icon: "◎", title: "Öğretmen Yer Değiştirme", detail: "Tercih ve talep analizleri", href: "/ogretmen-yer-degistirme" },
];

export default function HomePage() {
  return (
    <>
      <div className="top-strip">
        <div className="container top-strip-inner">
          <span>Atama ve tercih süreçlerinde güvenilir yol arkadaşınız.</span>
          <span>Bilgilendirme platformu · <a href="#hakkimizda">Hakkımızda</a></span>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-main">
          <Link href="/" className="brand" aria-label="Atama Rotası ana sayfa">
            <span className="brand-mark"><CompassMark /></span>
            <span>
              <span className="brand-name">atama <span>rotası</span></span>
              <span className="brand-caption">Doğru tercih, doğru yön</span>
            </span>
          </Link>
          <div className="header-actions">
            <Link className="header-link" href="/rehberler">Tüm Rehberler</Link>
            <Link className="header-cta" href="/rehberler">Araçları Keşfet <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <nav className="main-nav" aria-label="Ana menü">
          <div className="container nav-inner">
            <Link className="active" href="/">Ana Sayfa</Link>
            <Link href="/rehberler">Atama Rehberleri</Link>
            <Link href="/rehberler/saglik-bakanligi-kura">Sağlık Bakanlığı Kura</Link>
            <Link href="/rehberler/dhy-tercih">DHY Tercih</Link>
            <Link href="/rehberler/kpss-tercih">KPSS Tercih</Link>
            <Link href="/atama-takvimi">Atama Takvimi</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" /> Atama süreçleri artık daha anlaşılır</span>
              <h1>Atama yolculuğunuzda <span>doğru rotayı</span> bulun.</h1>
              <p className="hero-copy">Kura, atama ve tercih süreçlerine dair rehberler, kadro bilgileri ve karar vermenizi kolaylaştıran araçlar tek bir yerde.</p>
              <form className="hero-search" action="/rehberler" method="get">
                <input name="q" type="search" placeholder="Örn. Sağlık Bakanlığı kura, DHY, KPSS..." aria-label="Rehberlerde ara" />
                <button type="submit"><SearchIcon /> Ara</button>
              </form>
              <div className="hero-note"><span aria-hidden="true">✓</span> Resmî duyuruları esas alan, anlaşılır ve güncel içerikler.</div>
            </div>
            <div className="hero-visual" aria-hidden="true">
              <div className="hero-orbit"><div className="orbit-core"><CompassMark /></div></div>
              <div className="float-card one"><span className="float-icon">⌖</span><span><strong>Doğru bilgi</strong><small>Tek noktadan rehber</small></span></div>
              <div className="float-card two"><span className="float-icon">✓</span><span><strong>Planlı tercih</strong><small>Kararınızı kolaylaştırın</small></span></div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-head">
              <div><div className="section-kicker">Atama ve tercih araçları</div><h2 className="section-title">Aradığınız bilgiye kolayca ulaşın</h2><p className="section-description">Süreçlere özel rehber ve araçlarımızı keşfedin.</p></div>
              <Link className="text-link" href="/rehberler">Tümünü görüntüle →</Link>
            </div>
            <div className="tools-grid">
              {tools.map((tool) => (
                <Link className="tool-card" href={tool.href} key={tool.title}>
                  <div className="tool-top"><span className="tool-icon">{tool.icon}</span><span className="status">{tool.status}</span></div>
                  <h3>{tool.title}</h3>
                  <p>{tool.description}</p>
                  <div className="tool-bottom"><span>Detayları incele</span><span>→</span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 8 }}>
          <div className="container content-grid">
            <div className="panel">
              <div className="panel-head"><h3>Güncel duyurular</h3><Link className="text-link" href="/duyurular">Tüm duyurular →</Link></div>
              <div className="panel-body">
                <div className="notice-row"><div className="notice-date"><strong>—</strong><small>TARİH</small></div><div className="notice-copy"><strong>Resmî duyurular burada listelenecek</strong><small>Yalnızca yayımlanmış resmî kaynaklara dayalı bilgilendirmeler paylaşılacaktır.</small></div><span className="notice-tag">Bilgi</span></div>
                <div className="notice-row"><div className="notice-date"><strong>01</strong><small>MODÜL</small></div><div className="notice-copy"><strong>Sağlık Bakanlığı kura rehberi hazırlanıyor</strong><small>Kura süreci, başvuru adımları ve sonuç bilgileri.</small></div><span className="notice-tag">Hazırlık</span></div>
                <div className="notice-row"><div className="notice-date"><strong>02</strong><small>MODÜL</small></div><div className="notice-copy"><strong>DHY tercih robotu planlama aşamasında</strong><small>Münhal kadrolar ve tercih analizleri.</small></div><span className="notice-tag">Hazırlık</span></div>
              </div>
            </div>
            <aside className="panel">
              <div className="panel-head"><h3>Hızlı erişim</h3></div>
              <div className="side-list">
                {quickLinks.map((item) => <Link className="side-item" href={item.href} key={item.title}><span className="side-item-icon">{item.icon}</span><span><strong>{item.title}</strong><small>{item.detail}</small></span></Link>)}
              </div>
            </aside>
          </div>
        </section>

        <section className="container">
          <div className="info-band" id="hakkimizda">
            <div><h2>Atama sürecinizi bilgiyle yönetin.</h2><p>Rehberlerimizi ve araçlarımızı sürekli geliştiriyoruz.</p></div>
            <Link href="/rehberler">Platformu keşfedin <span aria-hidden="true">→</span></Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand">
              <Link href="/" className="brand"><span className="brand-mark"><CompassMark /></span><span><span className="brand-name">atama <span>rotası</span></span><span className="brand-caption">Doğru tercih, doğru yön</span></span></Link>
              <p>Atama, kura ve tercih süreçlerini daha anlaşılır hale getirmek için hazırlanmış bağımsız bilgilendirme platformu.</p>
            </div>
            <div className="footer-links">
              <div className="footer-col"><strong>Platform</strong><Link href="/rehberler">Tüm rehberler</Link><Link href="/atama-takvimi">Atama takvimi</Link><Link href="/duyurular">Duyurular</Link></div>
              <div className="footer-col"><strong>Modüller</strong><Link href="/rehberler/saglik-bakanligi-kura">Sağlık Bakanlığı</Link><Link href="/rehberler/dhy-tercih">DHY tercih</Link><Link href="/rehberler/kpss-tercih">KPSS tercih</Link></div>
            </div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} Atama Rotası</span><span>Resmî kurumların internet sitesi değildir.</span></div>
        </div>
      </footer>
    </>
  );
}