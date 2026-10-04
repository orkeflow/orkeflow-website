import type { Scenario, ScenarioTeam } from "./types";

export const teamLabels: Record<ScenarioTeam, string> = {
  satis: "Satış",
  destek: "Müşteri desteği",
  "e-ticaret": "E-ticaret",
  operasyon: "Operasyon",
};

export const scenarios: Scenario[] = [
  {
    slug: "satis-ve-crm",
    title: "Satış ve CRM",
    team: "satis",
    services: ["yapay-zeka-ajanlari", "is-akisi-otomasyonu", "entegrasyonlar"],
    summary:
      "Web formundan gelen talep kontrol edilir, sınıflandırılır, CRM'e yazılır ve satış ekibine takip görevi açılır.",
    problem:
      "Web formundan gelen talepler ortak bir e-posta kutusuna düşüyor. Biri talebi okuyup bilgileri CRM'e kopyalıyor, kime ait olduğuna karar veriyor ve hatırlatma kuruyor. Yoğun günlerde talepler geç işleniyor, bazıları hiç takip edilmiyor.",
    trigger: "Web sitesindeki iletişim formu gönderilir.",
    chain: ["Form talebi", "Alan kontrolü", "Talep sınıflandırma", "CRM kaydı", "Takip görevi"],
    dataFlow: [
      { name: "Form talebi", detail: "Ad, şirket, e-posta ve ihtiyaç açıklaması akışa alınır." },
      { name: "Alan kontrolü", detail: "Zorunlu alanlar ve e-posta biçimi kontrol edilir; eksik varsa kayıt işaretlenir." },
      { name: "Talep sınıflandırma", detail: "İhtiyaç metninden talep türü ve ilgili hizmet belirlenir." },
      { name: "CRM kaydı", detail: "Aynı şirket CRM'de varsa kayıt güncellenir, yoksa yeni kayıt açılır." },
      { name: "Takip görevi", detail: "İlgili satış temsilcisine son tarihli bir görev atanır." },
    ],
    agentEvaluation:
      "Ajan ihtiyaç açıklamasını okur ve talebi “yeni proje”, “mevcut müşteri sorusu” veya “iş birliği teklifi” gibi önceden tanımlı türlerden birine yerleştirir. Emin olamadığı talepleri “inceleme gerekli” olarak işaretler.",
    humanApproval:
      "“İnceleme gerekli” işaretli talepler ve yeni şirket kayıtları, CRM'e yazılmadan önce satış ekibinden birinin onayına düşer.",
    action:
      "Onaylanan kayıt CRM'e yazılır, takip görevi açılır ve ekibin kanalına kısa bir bildirim gider.",
    expected: [
      "Her form talebi CRM'de bir kayda ve bir sorumluya bağlanır.",
      "Eksik bilgili talepler ayrı bir listede görünür.",
      "Takip görevleri son tarihleriyle tek yerde izlenir.",
    ],
    filmDescription:
      "Yeni şirket talebi alınır. Zorunlu alanlar kontrol edilir ve ihtiyaç yeni proje olarak sınıflandırılır. Satış ekibi kaydı onayladıktan sonra CRM kaydı ve takip görevi oluşturulur.",
    isExample: true,
  },
  {
    slug: "musteri-destegi",
    title: "Müşteri desteği",
    team: "destek",
    services: ["yapay-zeka-ajanlari", "entegrasyonlar"],
    summary:
      "Gelen destek talebinin konusu belirlenir, bilgi kaynağına bakılır, yanıt taslağı hazırlanır ve ekip onayına sunulur.",
    problem:
      "Destek ekibi gün boyunca e-posta ve form üzerinden gelen talepleri sırayla okuyor. Taleplerin büyük kısmı sipariş durumu, iade koşulu veya teslimat süresi gibi tekrar eden sorular. Yanıtlar her seferinde elle yazılıyor ve acil talepler sırada bekliyor.",
    trigger: "Destek e-posta adresine veya destek formuna yeni bir talep gelir.",
    chain: ["Gelen talep", "Konu belirleme", "Bilgi kaynağına bakma", "Yanıt taslağı", "Ekip onayı"],
    dataFlow: [
      { name: "Gelen talep", detail: "Talep metni, kanal ve varsa sipariş numarası akışa alınır." },
      { name: "Konu belirleme", detail: "Talep teslimat, iade, ürün bilgisi veya diğer olarak etiketlenir." },
      { name: "Bilgi kaynağına bakma", detail: "Sık sorulan sorular dokümanı ve gerekiyorsa sipariş durumu kontrol edilir." },
      { name: "Yanıt taslağı", detail: "Bulunan bilgiye dayanan, kaynağı belirtilmiş bir yanıt taslağı hazırlanır." },
      { name: "Ekip onayı", detail: "Taslak, destek ekibinin onay kuyruğuna düşer." },
    ],
    agentEvaluation:
      "Ajan talebin konusunu ve aciliyet belirtilerini değerlendirir. Bilgi kaynağında yanıtı bulamazsa taslak yazmaz; talebi “yanıt bulunamadı” notuyla doğrudan ekibe aktarır.",
    humanApproval:
      "Hiçbir yanıt müşteriye ekip onayı olmadan gitmez. Temsilci taslağı olduğu gibi gönderebilir, düzenleyebilir veya reddedebilir.",
    action:
      "Onaylanan yanıt müşteriye gönderilir, talep kapatılır veya bir sonraki adıma göre ilgili ekibe aktarılır.",
    expected: [
      "Tekrar eden sorular için yanıt taslağı hazır olarak gelir.",
      "Acil işaretli talepler kuyruğun başında görünür.",
      "Bilgi kaynağında yanıtı olmayan sorular ayrıca listelenir; bu liste dokümanın güncellenmesine yardımcı olur.",
    ],
    filmDescription:
      "Siparişin teslimat durumu sorulur. Talep teslimat olarak etiketlenir. Sipariş durumu kaynaktan kontrol edilir ve kaynaklı bir yanıt taslağı hazırlanır. Destek temsilcisinin onayından sonra yanıt gönderilir.",
    isExample: true,
  },
  {
    slug: "e-ticaret",
    title: "E-ticaret",
    team: "e-ticaret",
    services: ["is-akisi-otomasyonu", "entegrasyonlar"],
    summary:
      "Yeni sipariş olayında veri kontrol edilir, operasyon görevi açılır, müşteri bilgilendirilir ve durum takip edilir.",
    problem:
      "Siparişler e-ticaret panelinde oluşuyor; depo listesi, kargo bilgisi ve müşteri bilgilendirmesi ayrı ayrı elle güncelleniyor. Adres veya stok sorunu olan siparişler ancak kargo aşamasında fark ediliyor.",
    trigger: "E-ticaret panelinde yeni bir sipariş oluşur veya sipariş durumu değişir.",
    chain: ["Sipariş olayı", "Veri kontrolü", "Operasyon görevi", "Bilgilendirme", "Durum takibi"],
    dataFlow: [
      { name: "Sipariş olayı", detail: "Sipariş numarası, ürünler, adres ve ödeme durumu akışa alınır." },
      { name: "Veri kontrolü", detail: "Adres alanları, stok durumu ve ödeme onayı kontrol edilir." },
      { name: "Operasyon görevi", detail: "Sorunsuz siparişler depo hazırlık listesine, sorunlu olanlar kontrol listesine yazılır." },
      { name: "Bilgilendirme", detail: "Müşteriye sipariş durumuna uygun bilgilendirme mesajı hazırlanır." },
      { name: "Durum takibi", detail: "Kargo bilgisi geldiğinde sipariş durumu güncellenir." },
    ],
    agentEvaluation:
      "Bu senaryonun büyük kısmı kurallı otomasyondur. Ajan yalnızca serbest metinli alanlara bakar: örneğin sipariş notundaki “kapıda bırakmayın” gibi talepleri operasyon görevine not olarak ekler.",
    humanApproval:
      "Adres veya stok sorunu olan siparişlerde müşteriye gidecek mesaj, operasyon ekibinin onayından sonra gönderilir.",
    action:
      "Depo görevi açılır, müşteri bilgilendirilir ve sipariş durumu bağlı araçlarda aynı anda güncellenir.",
    expected: [
      "Sorunlu siparişler kargo aşamasına gelmeden ayrı listede görünür.",
      "Depo ekibi hazırlık listesini tek yerden görür.",
      "Müşteri bilgilendirmeleri sipariş durumuyla tutarlı olur.",
    ],
    filmDescription:
      "Örnek bir siparişin stok ve ödeme kontrolleri geçer, adresinde eksik alan bulunur. Sipariş kontrol listesine ayrılır ve düzeltme görevi açılır. Operasyon ekibi adres düzeltme mesajını onayladıktan sonra müşteri bilgilendirilir.",
    isExample: true,
  },
  {
    slug: "operasyon-ve-raporlama",
    title: "Operasyon ve raporlama",
    team: "operasyon",
    services: ["raporlama", "entegrasyonlar", "surec-danismanligi"],
    summary:
      "Farklı veri kaynakları birleştirilir, doğrulanır, özet hazırlanır ve düzenli olarak ekiple paylaşılır.",
    problem:
      "Haftalık operasyon raporu için satış, destek ve sipariş araçlarından ayrı ayrı dosya indiriliyor. Dosyalar elle birleştiriliyor ve rapor hazırlanması yarım günü buluyor. Hatalı satırlar çoğu zaman rapor paylaşıldıktan sonra fark ediliyor.",
    trigger: "Her pazartesi sabahı belirlenen saatte akış başlar.",
    chain: ["Veri kaynakları", "Birleştirme", "Doğrulama", "Özet hazırlama", "Ekip paylaşımı"],
    dataFlow: [
      { name: "Veri kaynakları", detail: "Satış, destek ve sipariş araçlarından önceki haftanın kayıtları alınır." },
      { name: "Birleştirme", detail: "Kayıtlar ortak tanımlara göre tek bir tabloda birleştirilir." },
      { name: "Doğrulama", detail: "Eksik, tekrar eden veya beklenen aralık dışındaki değerler işaretlenir." },
      { name: "Özet hazırlama", detail: "Ölçüt sözlüğüne göre haftalık özet ve kısa açıklama taslağı hazırlanır." },
      { name: "Ekip paylaşımı", detail: "Onaylanan özet ekibin kullandığı kanala gönderilir." },
    ],
    agentEvaluation:
      "Ajan rakamları hesaplamaz; hesaplamalar kurallı adımlarda yapılır. Ajan yalnızca önceki haftaya göre belirgin değişimleri kısa bir açıklama taslağına dönüştürür.",
    humanApproval:
      "İşaretli satırlar ve açıklama taslağı, rapor paylaşılmadan önce operasyon sorumlusunun onayına gider.",
    action:
      "Onaylanan rapor ekiple paylaşılır; işaretli satırlar ilgili kişiye düzeltme görevi olarak atanır.",
    expected: [
      "Rapor her hafta aynı tanımlarla hazırlanır.",
      "Veri hataları rapor paylaşılmadan önce görünür olur.",
      "Ekip, raporu hazırlamak yerine okumaya zaman ayırır.",
    ],
    filmDescription:
      "Pazartesi tetikleyicisi satış, destek ve sipariş verilerini birleştirir. Kurallı doğrulama eksik satırı işaretler. Ajan, hesaplanmış değerler için açıklama taslağı hazırlar. Operasyon sorumlusu onayından sonra rapor paylaşılır ve eksik satır için düzeltme görevi açılır.",
    isExample: true,
  },
];

export function getScenario(slug: string): Scenario | undefined {
  return scenarios.find((s) => s.slug === slug);
}
