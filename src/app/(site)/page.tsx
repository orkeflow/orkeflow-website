import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { defaultOgImage, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { DiagnosticShuffler } from "@/components/landing/diagnostic-shuffler";
import { TelemetryTypewriter } from "@/components/landing/telemetry-typewriter";
import { StatusGrid } from "@/components/landing/status-grid";
import { CountUp } from "@/components/landing/count-up";
import { LandingLeadForm } from "@/components/landing/lead-form";
import { serviceOptions } from "@/content/services";
import { WhatsAppFloat } from "@/components/landing/whatsapp-float";
import { Reveal } from "@/components/landing/reveal";
import { FlowField } from "@/components/landing/flow-field";
import { LiveSystem } from "@/components/landing/live-system";
import { SitePreview } from "@/components/landing/site-preview";
import { SampleSites } from "@/components/landing/sample-sites";
import { ProcessTimeline } from "@/components/landing/process-timeline";
import { MiniFlow } from "@/components/landing/mini-flow";

// The page opens on the dark hero, so the browser chrome matches it; the rest of the site uses cream.
export const viewport: Viewport = { themeColor: "#0e0e12", colorScheme: "light" };

export const metadata: Metadata = {
  title: "Yapay Zekâ ile İş Otomasyonu ve Ajan Sistemleri",
  description:
    "Orkeflow, işletmelere yapay zekâ ajanları ve iş akışı otomasyonu kurar. Toptancılar için Tezgah Yazılı Sipariş, entegrasyon ve süreç danışmanlığı sunar.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Yapay Zekâ ile İş Otomasyonu ve Ajan Sistemleri | Orkeflow",
    description: siteConfig.description,
    url: "/",
    images: [defaultOgImage],
  },
  twitter: { card: "summary_large_image", images: [defaultOgImage.url] },
};

// Stagger helpers for the CSS motion layer (landing-motion.css).
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const w = (i: number) => ({ "--w": i }) as CSSProperties;

const PROCESS_STEPS = [
  {
    title: "Keşif & Analiz",
    body: "İş süreçlerinizi birlikte haritalandırıyoruz. Hangi adımlar tekrar ediyor, nerede zaman kayboluyor, nereyi otomatikleştirsek en çok değer üretir, darboğazları netleştiriyoruz.",
  },
  {
    title: "Tasarım & Prototip",
    body: "Otomasyonun akış şemasını ve mimarisini tasarlıyoruz. Hangi araç ve model nerede devreye girecek, insan onayı nerede gerekecek, her detayı önceden modelliyoruz.",
  },
  {
    title: "Geliştirme & Kurulum",
    body: "Otomasyonları kuruyor, yapay zekâ ajanlarını eğitiyor ve tüm sistemi entegre ediyoruz. Her adımda test senaryolarıyla canlıya hazır hale getiriyoruz.",
  },
  {
    title: "Teslim & Destek",
    body: "Dokümantasyon, ekip eğitimi ve izleme panelleriyle teslimatı tamamlıyoruz. İlk ay boyunca ince ayar ve kesintisiz destek sağlıyoruz.",
  },
];

export default function HomePage() {
  return (
    <div className="relative w-full overflow-hidden bg-[#F5F3EE] text-[#111111]">
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />

      {/* ========== 1. HERO SECTION ========== */}
      <section
        id="hero"
        className="relative flex min-h-[92dvh] flex-col justify-end overflow-hidden bg-[#0E0E12] text-white pt-28 pb-16 md:pb-24"
      >
        {/* Pure CSS High-Tech Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="orb-drift absolute -top-[15%] -right-[5%] h-[550px] w-[550px] rounded-full bg-[#E6531D]/20 blur-[140px]" />
          <div className="orb-drift-slow absolute bottom-[5%] -left-[10%] h-[450px] w-[450px] rounded-full bg-[#E6531D]/10 blur-[130px]" />
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
              backgroundSize: "3.5rem 3.5rem",
            }}
          />
          <Reveal variant="fade" className="absolute inset-0">
            <FlowField />
          </Reveal>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E12] via-transparent to-black/40" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-12">
          {/* Logo Badge */}
          <div className="hero-in mb-6 flex items-center gap-3" style={d(0)}>
            <div className="hero-emblem relative h-12 w-12 shrink-0">
              <Image
                src="/brand/orkeflow-emblem.png"
                alt="Orkeflow Logo"
                fill
                sizes="48px"
                className="object-contain drop-shadow-xl"
                priority
              />
            </div>
            <span className="font-medium text-xs uppercase tracking-[0.25em] text-white/60">
              Yapay Zekâ Otomasyon Ajansı
            </span>
          </div>

          {/* Heading */}
          <h1>
            <span style={d(120)} className="hero-in mb-2 block font-semibold text-2xl md:text-4xl tracking-tight text-white/90">
              Sistemi kur,
            </span>{" "}
            <span className="block font-medium tracking-tight text-5xl md:text-7xl lg:text-8xl leading-[0.95] text-white">
              <span className="hero-word text-[#E6531D]" style={d(260)}>Otomasyonu</span>{" "}
              <span className="hero-word" style={d(400)}>başlat.</span>
            </span>
          </h1>

          <p style={d(540)} className="hero-in mt-6 max-w-xl text-base md:text-lg leading-relaxed text-white/60">
            Yapay zekâ ajanları, iş akışı otomasyonları ve akıllı entegrasyonlarla{" "}
            <br className="hidden md:block" />
            tekrar eden işleri makinelere bırakın, siz büyümeye odaklanın.
          </p>

          {/* CTAs */}
          <div style={d(660)} className="hero-in mt-10 flex flex-col sm:flex-row gap-4">
            <a
              href="#iletisim"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E6531D] px-8 py-4 font-semibold text-base text-white shadow-xl shadow-[#E6531D]/25 transition-transform hover:scale-105"
            >
              <span>Ücretsiz Danışmanlık Al</span>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </a>
            <a
              href="#nasil-calisir"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-8 py-4 font-medium text-base text-white/80 transition-all hover:border-white/50 hover:text-white"
            >
              Nasıl Çalışır?
            </a>
          </div>

          {/* Stats Bar */}
          <div style={d(800)} className="hero-in mt-14 flex flex-wrap gap-8 md:gap-14 border-t border-white/10 pt-8">
            <div>
              <div className="font-semibold tabular-nums text-3xl md:text-4xl text-[#E6531D]">
                <CountUp target={50} suffix="+" />
              </div>
              <span className="mt-1 block font-medium text-xs uppercase tracking-widest text-white/50">
                Otomasyon Projesi
              </span>
            </div>
            <div>
              <div className="font-semibold tabular-nums text-3xl md:text-4xl text-white">
                %340
              </div>
              <span className="mt-1 block font-medium text-xs uppercase tracking-widest text-white/50">
                Verimlilik Artışı
              </span>
            </div>
            <div>
              <div className="font-semibold tabular-nums text-3xl md:text-4xl text-white">
                <CountUp target={1200} suffix="+" />
              </div>
              <span className="mt-1 block font-medium text-xs uppercase tracking-widest text-white/50">
                Saat Tasarruf / Ay
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========== 2. ŞU AN CANLIDA ========== */}
      <LiveSystem />

      {/* ========== 3. FEATURES / HİZMETLERİMİZ ========== */}
      <section id="hizmetler" className="py-24 px-6 bg-[#F5F3EE]">
        <div className="mx-auto max-w-6xl">
          <Reveal as="span" className="mb-3 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
            Hizmetlerimiz
          </Reveal>
          <Reveal as="h2" delay={80} className="mb-4 font-semibold text-3xl md:text-5xl tracking-tight text-[#111111]">
            İşinizi <span className="text-[#E6531D]">otomasyonla</span> dönüştürün
          </Reveal>
          <Reveal as="p" delay={160} className="mb-16 max-w-xl text-[#111111]/70 leading-relaxed">
            Her işletmenin tekrar eden süreçleri vardır. Biz bunları bulur,
            tasarlar ve yapay zekâyla çalışan sistemlere dönüştürürüz.
          </Reveal>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Card 1: Diagnostic Shuffler */}
            <Reveal delay={0} className="relative flex min-h-[340px] flex-col justify-between rounded-2xl border border-[#111111]/10 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
              <DiagnosticShuffler />
              <div>
                <h3 className="mb-1.5 font-semibold text-xl text-[#111111]">
                  <Link href="/hizmetler/yapay-zeka-ajanlari" className="after:absolute after:inset-0 after:rounded-2xl hover:text-[#E6531D]">
                    Yapay Zekâ Ajanları
                  </Link>
                </h3>
                <p className="text-sm text-[#111111]/70 leading-relaxed">
                  İşinize özel eğitilmiş, 7/24 müşterilerinizle konuşan ve veri işleyen akıllı dijital asistanlar.
                </p>
              </div>
            </Reveal>

            {/* Card 2: Telemetry Typewriter */}
            <Reveal delay={110} className="relative flex min-h-[340px] flex-col justify-between rounded-2xl border border-[#111111]/10 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
              <TelemetryTypewriter />
              <div>
                <h3 className="mb-1.5 font-semibold text-xl text-[#111111]">
                  <Link href="/hizmetler/is-akisi-otomasyonu" className="after:absolute after:inset-0 after:rounded-2xl hover:text-[#E6531D]">
                    İş Akışı Otomasyonu
                  </Link>
                </h3>
                <p className="text-sm text-[#111111]/70 leading-relaxed">
                  Faturadan kargoya, lead takibinden raporlamaya kadar tekrar eden tüm süreçleri otomatikleştiriyoruz.
                </p>
              </div>
            </Reveal>

            {/* Card 3: Status Grid */}
            <Reveal delay={220} className="relative flex min-h-[340px] flex-col justify-between rounded-2xl border border-[#111111]/10 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
              <StatusGrid />
              <div>
                <h3 className="mb-1.5 font-semibold text-xl text-[#111111]">
                  <Link href="/hizmetler/entegrasyonlar" className="after:absolute after:inset-0 after:rounded-2xl hover:text-[#E6531D]">
                    Sistem Kurulumu & Entegrasyon
                  </Link>
                </h3>
                <p className="text-sm text-[#111111]/70 leading-relaxed">
                  Müşteri kayıtları, muhasebe, e-ticaret: kullandığınız tüm yazılımları köprüleyerek tek bir senkronize altyapı kuruyoruz.
                </p>
              </div>
            </Reveal>

            {/* Card 4: Site Preview */}
            <Reveal delay={110} className="relative flex min-h-[340px] flex-col justify-between gap-6 rounded-2xl border border-[#111111]/10 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
              <SitePreview />
              <div>
                <h3 className="mb-1.5 font-semibold text-xl text-[#111111]">
                  <Link href="/hizmetler/web-sitesi-olusturma" className="after:absolute after:inset-0 after:rounded-2xl hover:text-[#E6531D]">
                    Web Sitesi Oluşturma
                  </Link>
                </h3>
                <p className="text-sm text-[#111111]/70 leading-relaxed">
                  İşinizi anlatan, hızlı açılan ve müşteriyi WhatsApp&apos;a ya da forma yönlendiren modern web siteleri kuruyoruz.{" "}
                  <a href="#ornek-siteler" className="relative z-10 font-semibold text-[#E6531D] hover:underline">Örneklere bakın</a>
                </p>
              </div>
            </Reveal>
          </div>

          <Link
            href="/hizmetler"
            className="mt-10 inline-block py-1 font-semibold text-[#111111] hover:text-[#E6531D]"
          >
            Tüm hizmetler: raporlama ve süreç danışmanlığı dahil <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* ========== 3b. ÖRNEK WEB SİTELERİ ========== */}
      <section id="ornek-siteler" className="py-24 px-6 bg-[#FAF8F5] border-t border-[#111111]/10">
        <div className="mx-auto max-w-6xl">
          <Reveal as="span" className="mb-3 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
            Örnek Web Siteleri
          </Reveal>
          <Reveal as="h2" delay={80} className="mb-4 font-semibold text-3xl md:text-5xl tracking-tight text-[#111111]">
            Kurduğumuz siteler <span className="text-[#E6531D]">nasıl görünür?</span>
          </Reveal>
          <Reveal as="p" delay={160} className="mb-14 max-w-xl text-[#111111]/70 leading-relaxed">
            Dört farklı sektör için hazırladığımız örnekler. Açın, gezin, sepete ürün ekleyin; her biri
            telefonda da aynı özenle çalışır.
          </Reveal>
          <SampleSites />
        </div>
      </section>

      {/* ========== 4. MANIFESTO / FELSEFEMİZ ========== */}
      <section className="relative overflow-hidden bg-[#111111] py-28 px-6 text-white">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px]">
            <div className="orb-breathe h-full w-full rounded-full bg-[#E6531D]/10 blur-[150px]" />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl">
          <Reveal as="span" className="mb-6 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
            Felsefemiz
          </Reveal>
          <Reveal as="p" delay={100} className="mb-8 text-lg md:text-xl text-white/50 leading-relaxed">
            Çoğu ajans size &ldquo;dijital dönüşüm&rdquo; satar.
            <br />
            Sonuç: karmaşık sistemler, yüksek bağımlılık, belirsiz sonuçlar.
          </Reveal>
          <Reveal as="h2" variant="fade" delay={250} className="font-medium tracking-tight text-4xl md:text-6xl lg:text-7xl leading-tight">
            <span className="word-rise" style={w(0)}>Biz</span>{" "}
            <span className="text-[#E6531D]">
              <span className="word-rise" style={w(1)}>çalışan</span>{" "}
              <span className="word-rise" style={w(2)}>sistem</span>
            </span>{" "}
            <span className="word-rise" style={w(3)}>kurarız.</span>
          </Reveal>
          <Reveal as="p" delay={700} className="mt-8 max-w-2xl text-base md:text-lg text-white/50 leading-relaxed">
            Ölçülebilir sonuçlar. Net teslimatlar. Kurulan sistem sizin
            mülkünüzdür. Biz desteği tamamlasak bile kesintisiz çalışmaya devam eder.
          </Reveal>
        </div>
      </section>

      {/* ========== 5. NASIL ÇALIŞIR ========== */}
      <section id="nasil-calisir" className="py-24 px-6 bg-[#F5F3EE]">
        <div className="mx-auto max-w-4xl">
          <Reveal as="span" className="mb-3 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
            Süreç
          </Reveal>
          <Reveal as="h2" delay={80} className="mb-4 font-semibold text-3xl md:text-5xl tracking-tight text-[#111111]">
            Nasıl <span className="text-[#E6531D]">çalışır?</span>
          </Reveal>
          <Reveal as="p" delay={160} className="mb-16 max-w-xl text-[#111111]/70 leading-relaxed">
            Dört aşamalı, şeffaf ve ölçülebilir bir yöntemle iş akışınızı baştan
            aşağı otomatikleştiriyoruz.
          </Reveal>

          <ProcessTimeline steps={PROCESS_STEPS} />
        </div>
      </section>

      {/* ========== 6. ÖRNEK SENARYOLAR ========== */}
      <section id="senaryolar" className="py-24 px-6 bg-[#FAF8F5] border-t border-[#111111]/10">
        <div className="mx-auto max-w-6xl">
          <Reveal as="span" className="mb-3 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
            Örnek Senaryolar
          </Reveal>
          <Reveal as="h2" delay={80} className="mb-4 font-semibold text-3xl md:text-5xl tracking-tight text-[#111111]">
            Ne tür işler <span className="text-[#E6531D]">otomatikleşir?</span>
          </Reveal>
          <Reveal as="p" delay={160} className="mb-16 max-w-xl text-[#111111]/70 leading-relaxed">
            Sektör fark etmez. Veri girdisi, karar aşaması veya çıktısı olan her
            süreç yapay zekâ ile otomatikleştirilebilir.
          </Reveal>

          <div className="grid gap-6 md:grid-cols-2">
            <Reveal delay={0} className="rounded-2xl border border-[#111111]/10 bg-white p-8 shadow-xs hover:border-[#E6531D]/40 transition-colors">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6531D]/10 font-semibold text-sm text-[#E6531D]">
                  01
                </span>
                <span className="font-medium text-xs uppercase tracking-wider text-[#E6531D]">
                  Müşteri Desteği
                </span>
              </div>
              <MiniFlow stops={["Mesaj", "Yapay zekâ yanıtı", "Yetkili"]} />
              <h3 className="mb-2 font-semibold text-xl text-[#111111]">
                7/24 Akıllı Destek Botu
              </h3>
              <p className="text-sm md:text-base text-[#111111]/70 leading-relaxed">
                WhatsApp ve web sitenizde müşteri sorularını karşılayın, sipariş
                durumunu iletin, sık sorulan soruları yanıtlayın. Kritik
                konularda yetkili personele anında devretsin.
              </p>
            </Reveal>

            <Reveal delay={120} className="rounded-2xl border border-[#111111]/10 bg-white p-8 shadow-xs hover:border-[#E6531D]/40 transition-colors">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6531D]/10 font-semibold text-sm text-[#E6531D]">
                  02
                </span>
                <span className="font-medium text-xs uppercase tracking-wider text-[#E6531D]">
                  Satış & CRM
                </span>
              </div>
              <MiniFlow stops={["Form", "Skor", "E-posta"]} />
              <h3 className="mb-2 font-semibold text-xl text-[#111111]">
                Otomatik Lead Takibi
              </h3>
              <p className="text-sm md:text-base text-[#111111]/70 leading-relaxed">
                Formlardan ve sosyal kanallardan gelen her lead&apos;i CRM&apos;e
                kaydedin, ilgi düzeyine göre puanlayın ve kişiselleştirilmiş
                otomatik e-posta serileriyle dönüşümü artırın.
              </p>
            </Reveal>

            <Reveal delay={0} className="rounded-2xl border border-[#111111]/10 bg-white p-8 shadow-xs hover:border-[#E6531D]/40 transition-colors">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6531D]/10 font-semibold text-sm text-[#E6531D]">
                  03
                </span>
                <span className="font-medium text-xs uppercase tracking-wider text-[#E6531D]">
                  Raporlama
                </span>
              </div>
              <MiniFlow stops={["Veri", "Özet", "E-posta"]} />
              <h3 className="mb-2 font-semibold text-xl text-[#111111]">
                Otomatik Rapor Üretimi
              </h3>
              <p className="text-sm md:text-base text-[#111111]/70 leading-relaxed">
                Haftalık ciro, reklam harcaması, stok durumu veya ekip
                performansı. Her pazartesi otomatik üretilsin, özet çıkarılsın
                ve yöneticilere e-postayla iletilsin.
              </p>
            </Reveal>

            <Reveal delay={120} className="rounded-2xl border border-[#111111]/10 bg-white p-8 shadow-xs hover:border-[#E6531D]/40 transition-colors">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6531D]/10 font-semibold text-sm text-[#E6531D]">
                  04
                </span>
                <span className="font-medium text-xs uppercase tracking-wider text-[#E6531D]">
                  E-Ticaret
                </span>
              </div>
              <MiniFlow stops={["Sipariş", "Fatura", "Kargo SMS"]} />
              <h3 className="mb-2 font-semibold text-xl text-[#111111]">
                Sipariş & Stok Otomasyonu
              </h3>
              <p className="text-sm md:text-base text-[#111111]/70 leading-relaxed">
                Yeni sipariş düştüğünde e-faturayı otomatik kesin, kargo etiketini
                bastırın, müşteriye takip bağlantısını SMS ile yollayın ve stok
                azaldığında tedarikçiye taslak sipariş açın.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ========== 7. HAKKIMIZDA ========== */}
      <section id="hakkimizda" className="py-24 px-6 bg-[#F5F3EE]">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-12 md:grid-cols-2 items-center">
            <Reveal variant="left">
              <span className="mb-3 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
                Hakkımızda
              </span>
              <h2 className="mb-6 font-semibold text-3xl md:text-4xl tracking-tight text-[#111111]">
                Teknoloji ajansı değil,
                <br />
                <span className="text-[#E6531D]">
                  otomasyon ortağı.
                </span>
              </h2>
              <p className="mb-4 text-[#111111]/70 leading-relaxed">
                Orkeflow olarak inanıyoruz ki her işletme, doğru sistemlerle çok
                daha az insan eforuyla çok daha fazlasını başarabilir. Amacımız
                karmaşık yazılımlar satmak değil,{" "}
                <strong className="text-[#111111]">
                  işinizi gerçekten hafifleten akıllı sistemler kurmak.
                </strong>
              </p>
              <p className="mb-8 text-[#111111]/70 leading-relaxed">
                Yapay zekâ ajanları ve sistem entegrasyonlarıyla rutin işleri
                makinelere devreder, ekibinizin en yaratıcı ve stratejik işlere
                odaklanmasını sağlarız.
              </p>
              <div className="flex flex-wrap gap-4 text-sm font-medium">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#111111]/15 bg-white px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-[#E6531D]" />
                  Şeffaf Süreç
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#111111]/15 bg-white px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-[#E6531D]" />
                  Ölçülebilir Sonuçlar
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#111111]/15 bg-white px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-[#E6531D]" />
                  Mülkiyeti Size Ait Sistem
                </span>
              </div>
            </Reveal>

            {/* Agency Info Card */}
            <Reveal variant="right" delay={150} className="relative isolate">
              <div className="rounded-3xl border border-white/10 bg-[#111111] p-8 text-white shadow-2xl">
                <div className="mb-6 flex items-center gap-4">
                  <div className="relative h-12 w-12 shrink-0 rounded-xl bg-white/10 p-1.5 flex items-center justify-center">
                    <Image
                      src="/brand/orkeflow-emblem.png"
                      alt="Orkeflow Logo"
                      fill
                      sizes="48px"
                      className="object-contain"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-lg text-white">Orkeflow</p>
                    <p className="font-medium text-xs text-white/50">
                      Yapay Zekâ & Otomasyon Ajansı
                    </p>
                  </div>
                </div>
                <div className="space-y-3.5 border-t border-white/10 pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-xs text-white/50">Kuruluş</span>
                    <span className="font-semibold">2026</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-xs text-white/50">Odak</span>
                    <span className="font-semibold">Yapay Zekâ Ajanları & Otomasyon</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-xs text-white/50">Durum</span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      Aktif Danışmanlık Kabul Ediliyor
                    </span>
                  </div>
                </div>
              </div>
              <div className="offset-frame absolute -bottom-3 -right-3 -z-10 h-full w-full rounded-3xl border-2 border-[#E6531D]/20" />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ========== 8. İLETİŞİM / CTA LEAD FORM ========== */}
      <section
        id="iletisim"
        className="relative overflow-hidden bg-[#111111] py-28 px-6 text-white"
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="orb-drift absolute -bottom-[20%] right-0 h-[500px] w-[500px] rounded-full bg-[#E6531D]/15 blur-[140px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <Reveal as="span" className="mb-3 block font-medium text-xs uppercase tracking-[0.25em] text-[#E6531D]">
            İletişim
          </Reveal>
          <Reveal as="h2" delay={80} className="mb-4 font-medium tracking-tight text-4xl md:text-6xl text-white">
            Bir adım atın,{" "}
            <span className="text-[#E6531D]">gerisini biz halledelim.</span>
          </Reveal>
          <Reveal as="p" delay={160} className="mx-auto mb-14 max-w-xl text-sm md:text-base text-white/60 leading-relaxed">
            İlgilendiğiniz hizmeti seçin, bilgilerinizi bırakın; size 48 saat
            içinde dönelim. İlk danışmanlık ücretsizdir.
          </Reveal>

          <Reveal delay={240} className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-md shadow-2xl text-left">
            <LandingLeadForm options={serviceOptions} />
          </Reveal>
        </div>
      </section>

      {/* Floating WhatsApp Button */}
      <WhatsAppFloat />
    </div>
  );
}
