import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { QuestionBlocks, QuestionIndex } from "@/components/question-blocks";
import { claudeBlocks } from "@/content/model-sayfalari";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Claude ile İş Otomasyonu: Ne Zaman, Nasıl?",
  description:
    "Claude iş otomasyonunda iki rolde kullanılır: akışın içindeki model ve otomasyonu geliştiren asistan. Orkeflow'un Claude'u nasıl kullandığı, örnekleriyle.",
  path: "/claude-ile-is-otomasyonu",
});

export default function ClaudePage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Claude ile iş otomasyonu", path: "/claude-ile-is-otomasyonu" }]}
        title="Claude ile iş otomasyonu"
        lead="Claude bir iş akışının içinde mesaj okuyan bir model olarak da, o akışı geliştiren bir yazılım asistanı olarak da kullanılabilir. Bu sayfa iki rolün farkını, bizim Claude'u nasıl kullandığımızı ve bir model seçerken nelere bakılacağını anlatır."
      >
        <QuestionIndex blocks={claudeBlocks} />
      </PageHead>

      <QuestionBlocks blocks={claudeBlocks} />

      <CtaBand
        source="claude-ile-is-otomasyonu"
        service="yapay-zeka-ajanlari"
        title="Otomasyonunuzu doğru modelle, denetlenebilir biçimde kuralım."
        text="Hangi işi otomatikleştirmek istediğinizi birkaç cümleyle anlatın. Model seçimini sizin gerçek mesajlarınızla deneyerek yaparız."
        secondary={{ href: "/isletmeler-icin-yapay-zeka", label: "İşletmeler için yapay zekâ" }}
      />
    </>
  );
}
