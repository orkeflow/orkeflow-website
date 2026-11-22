import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { QuestionBlocks, QuestionIndex } from "@/components/question-blocks";
import { aiGuideBlocks } from "@/content/isletmeler-icin-yapay-zeka";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "İşletmeler için Yapay Zekâ: Nerede İşe Yarar?",
  description:
    "Yapay zekâ bir işletmede hangi işi üstlenir, hangi işte tek başına bırakılmamalı, maliyeti neye bağlıdır ve nasıl başlanır? Canlıda çalışan bir örnekle.",
  path: "/isletmeler-icin-yapay-zeka",
});

export default function AiForBusinessPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "İşletmeler için yapay zekâ", path: "/isletmeler-icin-yapay-zeka" }]}
        title="İşletmeler için yapay zekâ"
        lead="Yapay zekâ her işi çözmez; ama doğru işe konduğunda bir ekibin her gün tekrar ettiği okuma ve yazma işini üstlenir. Bu sayfa hangi işte işe yaradığını, hangisinde tek başına bırakılmaması gerektiğini ve nasıl başlanacağını canlıda çalışan bir örnekle anlatır."
      >
        <QuestionIndex blocks={aiGuideBlocks} />
      </PageHead>

      <QuestionBlocks blocks={aiGuideBlocks} />

      <CtaBand
        source="isletmeler-icin-yapay-zeka"
        service="yapay-zeka-ajanlari"
        title="Yapay zekânın sizin işinizde nereye oturacağını birlikte bulalım."
        text="Her gün tekrar eden bir işi birkaç cümleyle anlatın. Yapay zekâya uygun olup olmadığını ilk görüşmede açıkça söyleriz."
        secondary={{ href: "/hizmetler/yapay-zeka-ajanlari", label: "Yapay zekâ ajanları" }}
      />
    </>
  );
}
