import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { LeadForm } from "@/components/lead-form";
import { serviceOptions } from "@/content/services";
import { deliveryStatus } from "@/lib/lead/delivery";
import { pageMetadata } from "@/lib/seo";
import { siteConfig, socialLinks } from "@/lib/site-config";

export const metadata = pageMetadata({
  title: "Projenizi anlatın",
  description:
    "Otomatikleştirmek istediğiniz süreci birkaç cümleyle anlatın. Talebiniz kaydedilir ve size bir talep numarası verilir.",
  path: "/iletisim",
});

export default async function ContactPage({ searchParams }: PageProps<"/iletisim">) {
  const params = await searchParams;
  // Only the service choice travels in the URL; no personal data is read from it.
  const requested = typeof params.hizmet === "string" ? params.hizmet : undefined;
  const initialService = serviceOptions.some((o) => o.value === requested) ? requested : undefined;
  const delivery = deliveryStatus();
  const { contact } = siteConfig;
  const hasChannels = Boolean(contact.email || contact.phone || contact.address || socialLinks.length);

  return (
    <>
      <PageHead
        crumbs={[{ name: "İletişim", path: "/iletisim" }]}
        title="Projenizi anlatın"
        lead="Hangi işi tekrar tekrar yaptığınızı birkaç cümleyle yazmanız yeterli. Fiyat veya süre konuşmadan önce süreci anlamak isteriz."
      />

      <section aria-label="Proje talep formu" className="section pt-12 lg:pt-16">
        <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <LeadForm
              initialService={initialService}
              delivery={{
                configured: delivery.configured,
                localFile: delivery.localFile,
                development: delivery.development,
              }}
            />
          </div>

          <aside aria-label="Form hakkında" className="lg:col-span-4 lg:col-start-9">
            <div className="grid gap-10 lg:sticky lg:top-[calc(var(--header-h)+32px)]">
              <div>
                <h2 className="t-h3">Gönderdikten sonra</h2>
                <ol className="route mt-5 text-[0.98rem]">
                  <li className="route__stop">
                    <span aria-hidden="true" className="ring stage-in route__ring" />
                    <span>Talebiniz kaydedilir ve size bir talep numarası gösterilir.</span>
                  </li>
                  <li className="route__stop">
                    <span aria-hidden="true" className="ring stage-process route__ring" />
                    <span>Anlattığınız süreci okuyup akışa uygun kısmını değerlendiririz.</span>
                  </li>
                  <li className="route__stop">
                    <span aria-hidden="true" className="ring stage-agent route__ring" />
                    <span>Verdiğiniz e-posta adresinden size ulaşırız.</span>
                  </li>
                </ol>
              </div>

              <div className="border-t border-rule pt-8">
                <h2 className="t-h3">Verileriniz</h2>
                <p className="mt-3 text-[0.98rem] text-[#c4d0e0]">
                  Bu formla paylaştığınız bilgiler yalnızca proje talebinize yanıt vermek için kullanılır ve ölçüm
                  araçlarına gönderilmez. Parola, erişim anahtarı veya müşterilerinize ait kişisel veri yazmayın.
                </p>
                <Link href="/gizlilik" className="link-quiet mt-3 inline-flex min-h-11 items-center text-[0.98rem]">
                  Gizlilik bilgilendirmesini okuyun
                </Link>
              </div>

              {hasChannels ? (
                <div className="border-t border-rule pt-8">
                  <h2 className="t-h3">Diğer kanallar</h2>
                  <ul className="mt-3 grid text-[0.98rem]">
                    {contact.email ? (
                      <li>
                        <a className="link-quiet inline-flex min-h-11 items-center" href={`mailto:${contact.email}`}>
                          {contact.email}
                        </a>
                      </li>
                    ) : null}
                    {contact.phone ? (
                      <li>
                        <a
                          className="link-quiet inline-flex min-h-11 items-center"
                          href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}
                        >
                          {contact.phone}
                        </a>
                      </li>
                    ) : null}
                    {contact.address ? <li className="py-2 text-mute">{contact.address}</li> : null}
                    {socialLinks.map(([label, href]) => (
                      <li key={label}>
                        <a className="link-quiet inline-flex min-h-11 items-center" href={href} rel="noopener noreferrer">
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
