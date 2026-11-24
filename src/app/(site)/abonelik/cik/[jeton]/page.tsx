import type { Metadata } from "next";

export const metadata: Metadata = { title: "E-posta tercihi", robots: { index: false, follow: false } };

// Linked from the few customer mails sent before the customer list was removed (2026-11-24). No more such
// mail is sent to anyone, so there is nothing to record: the page only says so.
export default function CikisPage() {
  return (
    <section className="section pt-12 lg:pt-16">
      <div className="shell grid max-w-[60ch] gap-6">
        <h1 className="t-h2">E-posta tercihi</h1>
        <p className="text-mute">
          Orkeflow olarak size bir daha tanıtım e-postası göndermeyeceğiz. Başka bir şey yapmanıza gerek yok.
        </p>
      </div>
    </section>
  );
}
