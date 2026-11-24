import type { Metadata } from "next";
import { CikisForm } from "./cikis-form";

export const metadata: Metadata = { title: "E-posta tercihi", robots: { index: false, follow: false } };

// Linked from every Müşteri Listesi mail. The click itself changes nothing; the button does,
// so link scanners in mail systems cannot opt someone out by opening the page.
export default async function CikisPage({ params }: PageProps<"/abonelik/cik/[jeton]">) {
  const { jeton } = await params;
  return (
    <section className="section pt-12 lg:pt-16">
      <div className="shell grid max-w-[60ch] gap-6">
        <h1 className="t-h2">E-posta tercihi</h1>
        <p className="text-mute">
          Orkeflow&apos;dan aldığınız tanıtım e-postalarını bir daha almak istemiyorsanız aşağıdaki düğmeye basın.
          Adresiniz listemizden çıkar ve size bir daha bu tür bir e-posta göndermeyiz.
        </p>
        <CikisForm jeton={jeton} />
      </div>
    </section>
  );
}
