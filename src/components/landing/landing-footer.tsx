import Image from "next/image";
import Link from "next/link";
import { FooterLegal } from "./footer-legal";

export function LandingFooter() {
  return (
    <footer className="mt-auto rounded-t-[2.5rem] md:rounded-t-[4rem] bg-[#111111] px-6 pt-16 pb-8 text-white/70">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-12 md:grid-cols-4 mb-16">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="mb-4 flex items-center gap-3">
              <div className="relative h-9 w-9 shrink-0">
                <Image
                  src="/brand/orkeflow-emblem.png"
                  alt="Orkeflow Logo"
                  fill
                  sizes="36px"
                  className="object-contain"
                />
              </div>
              <span className="font-semibold text-xl text-white">Orkeflow</span>
            </div>
            <p className="text-sm text-white/60 leading-relaxed">
              Yapay zekâ ve otomasyonla işletmenizin iş akışlarını dijitalleştiriyor, rutin iş yükünü ortadan kaldırıyoruz.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="mb-4 font-medium text-xs uppercase tracking-widest text-white/40">
              Gezinme
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#hizmetler" className="hover:text-[#E6531D] transition-colors">
                  Hizmetler
                </Link>
              </li>
              <li>
                <Link href="/#nasil-calisir" className="hover:text-[#E6531D] transition-colors">
                  Nasıl Çalışır
                </Link>
              </li>
              <li>
                <Link href="/#hakkimizda" className="hover:text-[#E6531D] transition-colors">
                  Hakkımızda
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#E6531D] transition-colors">
                  Blog
                </Link>
              </li>
              <li>
                <Link href="/isletmeler-icin-yapay-zeka" className="hover:text-[#E6531D] transition-colors">
                  İşletmeler için Yapay Zekâ
                </Link>
              </li>
              <li>
                <Link href="/claude-ile-is-otomasyonu" className="hover:text-[#E6531D] transition-colors">
                  Claude ile Otomasyon
                </Link>
              </li>
              <li>
                <Link href="/chatgpt-openai-entegrasyonu" className="hover:text-[#E6531D] transition-colors">
                  ChatGPT ve OpenAI Entegrasyonu
                </Link>
              </li>
              <li>
                <Link href="/#iletisim" className="hover:text-[#E6531D] transition-colors">
                  İletişim & Teklif
                </Link>
              </li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="mb-4 font-medium text-xs uppercase tracking-widest text-white/40">
              Hizmetlerimiz
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/whatsapp-siparis-asistani" className="hover:text-[#E6531D] transition-colors">
                  WhatsApp Sipariş Asistanı
                </Link>
              </li>
              <li>
                <Link href="/#hizmetler" className="hover:text-[#E6531D] transition-colors">
                  Yapay Zekâ Ajanları
                </Link>
              </li>
              <li>
                <Link href="/#hizmetler" className="hover:text-[#E6531D] transition-colors">
                  İş Akışı Otomasyonu
                </Link>
              </li>
              <li>
                <Link href="/#hizmetler" className="hover:text-[#E6531D] transition-colors">
                  Sistem Entegrasyonu
                </Link>
              </li>
              <li>
                <Link href="/#hizmetler" className="hover:text-[#E6531D] transition-colors">
                  Raporlama & Analiz
                </Link>
              </li>
              <li>
                <Link href="/#ornek-siteler" className="hover:text-[#E6531D] transition-colors">
                  Web Sitesi Oluşturma
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 font-medium text-xs uppercase tracking-widest text-white/40">
              İletişim
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href="mailto:info@orkeflow.com"
                  className="flex items-center gap-2 hover:text-[#E6531D] transition-colors"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  <span>info@orkeflow.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/905441089676"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-[#E6531D] transition-colors"
                >
                  <svg className="h-4 w-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  </svg>
                  <span>WhatsApp Danışma Hattı</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 md:flex-row text-xs font-medium text-white/40">
          <p>© {new Date().getFullYear()} Orkeflow. Tüm hakları saklıdır.</p>
          <FooterLegal />
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Sistem Aktif</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

