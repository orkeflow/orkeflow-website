import { siteConfig } from "@/lib/site-config";
import { Alert } from "./icons";

/** Shown until the business confirms its legal entity and approves the texts. */
export function LegalDraftNotice() {
  if (siteConfig.company.legalTextsApproved && siteConfig.company.legalName) return null;
  return (
    <div className="note flex gap-3 text-[0.98rem] text-[#c4d0e0]" role="note">
      <Alert size={20} className="mt-0.5 shrink-0 text-violet" />
      <p>
        <strong className="font-medium text-ink">Taslak bilgilendirme.</strong> Bu metin sitenin bugün nasıl
        çalıştığını anlatır. Veri sorumlusunun unvanı, iletişim bilgileri ve hukuki değerlendirmesi eklenip
        onaylandığında güncellenecektir.
      </p>
    </div>
  );
}
