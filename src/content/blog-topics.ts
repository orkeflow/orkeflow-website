// Blog topics. Kept free of server imports so client components can use the labels.
export const blogTopics = ["toptanci-siparis", "otomasyon", "yapay-zeka"] as const;

export type BlogTopic = (typeof blogTopics)[number];

export const topicLabels: Record<BlogTopic, string> = {
  "toptanci-siparis": "Toptancı ve Sipariş",
  otomasyon: "Otomasyon",
  "yapay-zeka": "Yapay Zekâ",
};

// Short intro under each topic page's list: says what the topic covers so the page answers a question on its own.
export const topicIntros: Record<BlogTopic, { question: string; paragraphs: string[] }> = {
  "toptanci-siparis": {
    question: "Toptancı ve sipariş yazılarında neyi anlatıyoruz?",
    paragraphs: [
      "Bu başlık altındaki yazılar, siparişlerini WhatsApp, telefon ya da e-postayla alan toptancıların ve bayileriyle çalışan işletmelerin karşılaştığı sorunları ele alır: dağınık gelen siparişler, yanlış yazılan ürün adları ve adetler, stok ve sevkiyat bilgisini müşteriye zamanında iletmek.",
      "Yazılar, siparişi alan kişinin işini kolaylaştıran ve hatayı azaltan pratik adımlara odaklanır. Sipariş anında hangi bilginin mutlaka sorulması gerektiği, siparişin kim tarafından ve hangi noktada onaylandığı gibi konular, herhangi bir yazılım seçiminden önce netleşmesi gereken sorulardır. Her yazının sonunda başvurulan kaynaklar listelenir.",
      "Bu yazıların arkasında kendi sipariş ürünümüzü (bugünkü adıyla Tezgah Yazılı Sipariş) geliştirirken karşılaştığımız sorular var. Serbest yazılan ürün adlarını, “geçen seferki gibi” diye verilen siparişleri ve bir bayinin her zamankinden çok yüksek yazdığı miktarları ayrı ayrı ele almak zorunda kaldık. Yazılarda bu deneyimden çıkan ve herhangi bir toptancının kendi sürecine uygulayabileceği kontrol noktalarını paylaşıyoruz.",
    ],
  },
  otomasyon: {
    question: "Otomasyon yazılarında hangi sorulara cevap veriyoruz?",
    paragraphs: [
      "Bu başlık altındaki yazılar, bir işletmenin tekrar eden işlerini otomatikleştirmeden önce sorduğu soruları ele alır: hangi iş otomasyona uygundur, başlamadan önce neyin yazılı hâle gelmesi gerekir, istisnalar ve hatalar nasıl yönetilir.",
      "Yazılar belirli bir araca bağlı değildir. Amaç, kendi sürecinize bakıp doğru soruyu sorabilmenizdir. Bir akışın sahibi kim, hangi adımda insan onayı gerekir, akış durduğunda kim haberdar olur gibi konular teknik seçimden önce gelir. Bu sorular netleşmeden kurulan bir otomasyon, işi hızlandırmak yerine hatayı daha hızlı çoğaltabilir. Her yazının sonunda başvurulan kaynaklar listelenir.",
    ],
  },
  "yapay-zeka": {
    question: "Yapay zekâ yazılarında neyi anlatıyoruz?",
    paragraphs: [
      "Bu başlık altındaki yazılar, yapay zekânın bir işletmenin günlük işinde nerede işe yaradığını ve nerede yaramadığını sade bir dille anlatır. Yapay zekâ ajanı ile kural tabanlı otomasyon arasındaki fark, bir modelin hangi kararları tek başına verebileceği ve hangi adımda bir insanın onayına ihtiyaç duyulduğu bu yazıların ana konularıdır.",
      "Yapay zekâ her işe uygun değildir. Kuralı net olan bir iş için klasik otomasyon çoğu zaman daha ucuz ve daha öngörülebilirdir. Serbest yazılmış bir talebi anlamak ya da belirsiz bir durumu sınıflandırmak gereken yerde ise yapay zekâ fark yaratır. Modelin yanılabileceğini baştan kabul eden bir akış, hatayı müşteriye ulaşmadan yakalar. Yazılar bu ayrımı örneklerle yapar ve her yazının sonunda kaynaklarını gösterir.",
    ],
  },
};

// Guide page each topic's articles link to, so every new post strengthens a target page.
export const topicGuides: Partial<Record<BlogTopic, { href: string; label: string }>> = {
  "toptanci-siparis": { href: "/tezgah-yazili-siparis", label: "Tezgah Yazılı Sipariş" },
  "yapay-zeka": { href: "/isletmeler-icin-yapay-zeka", label: "İşletmeler için yapay zekâ" },
  otomasyon: { href: "/claude-ile-is-otomasyonu", label: "Claude ile iş otomasyonu" },
};

export function isBlogTopic(value: string): value is BlogTopic {
  return (blogTopics as readonly string[]).includes(value);
}
