import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { QuestionBlocks, QuestionIndex } from "@/components/question-blocks";
import { openaiBlocks } from "@/content/model-sayfalari";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "ChatGPT ve OpenAI'yi Şirketinize Bağlamak",
  description:
    "OpenAI modelini şirket sistemlerine bağlamak: cevap nasıl kontrol edilir, veri ne olur, önbellek maliyeti nasıl düşürür, hizmet çökerse ne olur.",
  path: "/chatgpt-openai-entegrasyonu",
});

export default function OpenAiPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "ChatGPT ve OpenAI entegrasyonu", path: "/chatgpt-openai-entegrasyonu" }]}
        title="ChatGPT ve OpenAI'yi şirketinize bağlamak"
        lead="OpenAI'nin modeli, bir çalışanın elle kullandığı sohbet ekranından çıkıp işin içine yerleştiğinde gerçek fayda üretir. Bu sayfa, canlıda çalışan bir entegrasyon üzerinden cevabın nasıl denetlendiğini, verinin ne olduğunu ve maliyetin nasıl düşük tutulduğunu anlatır."
      >
        <QuestionIndex blocks={openaiBlocks} />
      </PageHead>

      <QuestionBlocks blocks={openaiBlocks} />

      <CtaBand
        source="chatgpt-openai-entegrasyonu"
        service="entegrasyonlar"
        title="Yapay zekâyı kopyala ve yapıştırdan çıkarıp işin içine yerleştirelim."
        text="Hangi işte ChatGPT'yi elle kullandığınızı anlatın. O adımın entegrasyona uygun olup olmadığını ilk görüşmede söyleriz."
        secondary={{ href: "/hizmetler/entegrasyonlar", label: "Entegrasyonlar" }}
      />
    </>
  );
}
