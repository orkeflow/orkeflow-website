import type { Faq, ProcessStage } from "./types";

/**
 * "Çözülen iş yükü" ledger rows: what the team does by hand vs. in a flow.
 * `hero` is the short form listed in the first viewport; `agent` marks rows
 * where an AI agent takes part (the connector shows the mark).
 */
export const workloadRows = [
  {
    id: "manuel-veri-aktarimi",
    hero: "Form bilgisini CRM'e elle aktarmak",
    agent: false,
    name: "Manuel veri aktarımı",
    today: "Formdan gelen bilgiyi önce tabloya, sonra CRM'e tek tek kopyalamak.",
    flow: "Kayıt geldiği anda alanlar kontrol edilir ve doğru sisteme yazılır; eksik varsa ekip uyarılır.",
  },
  {
    id: "daginik-talepler",
    hero: "Destek taleplerini tek tek okuyup dağıtmak",
    agent: true,
    name: "Dağınık talepler",
    today: "E-posta, form ve mesajla gelen talepleri okuyup kime ait olduğuna elle karar vermek.",
    flow: "Ajan talebi okur, konusunu ve önceliğini belirler, ilgili ekibin kuyruğuna koyar.",
  },
  {
    id: "tekrar-eden-takip",
    hero: "Teklif ve ödeme takibini hatırlatıcıyla yürütmek",
    agent: true,
    name: "Tekrar eden takip",
    today: "Teklif, ödeme ya da dönüş bekleyen işleri hatırlatıcılarla kovalamak.",
    flow: "Süre dolduğunda takip görevi açılır; gerekiyorsa mesaj taslağı onaya gelir.",
  },
  {
    id: "rapor-hazirligi",
    hero: "Her ay aynı raporu baştan hazırlamak",
    agent: false,
    name: "Rapor hazırlığı",
    today: "Her ay aynı tabloları birkaç kaynaktan indirip elle birleştirmek.",
    flow: "Veriler düzenli toplanır, doğrulanır ve özet ekiple paylaşılır.",
  },
] as const;

export const processStages: ProcessStage[] = [
  {
    name: "Keşif",
    summary: "Süreci, kullandığınız araçları ve tekrar eden işi birlikte çıkarırız.",
    whatHappens: [
      "Süreci yürüten kişilerle görüşmeler",
      "Kullanılan araçların ve erişim seçeneklerinin incelenmesi",
      "Otomasyona uygun adımların belirlenmesi",
    ],
    fromYou: "Süreci bilen kişilerle görüşme zamanı, örnek kayıtlar ve araç listesi.",
    deliverable: "Mevcut süreç haritası ve önerilen kapsam.",
  },
  {
    name: "Akış tasarımı",
    summary: "Adımları, kararları ve insan onayı noktalarını yazılı bir akışa dökeriz.",
    whatHappens: [
      "Tetikleyici, kontroller ve aksiyonların tanımlanması",
      "İstisnaların ve hata durumlarının belirlenmesi",
      "Onay noktalarının ve sorumluların netleşmesi",
    ],
    fromYou: "Tasarım üzerindeki geri bildirim ve onay noktalarına dair kararlar.",
    deliverable: "Onaylanmış akış tasarımı ve pilot kapsamı.",
  },
  {
    name: "Pilot ve doğrulama",
    summary: "Akışı sınırlı bir kapsamda, gerçek iş üzerinde deneriz.",
    whatHappens: [
      "Akışın test ortamında veya dar kapsamda kurulması",
      "Sonuçların ekiple birlikte kontrol edilmesi",
      "Kural ve onay noktalarının gerekirse güncellenmesi",
    ],
    fromYou: "Pilot sırasında sonuçları kontrol edecek bir kişi.",
    deliverable: "Doğrulanmış akış ve pilot notları.",
  },
  {
    name: "Devreye alma",
    summary: "Doğrulanan akışı günlük kullanıma alır, ekibinize devrederiz.",
    whatHappens: [
      "Akışın tam kapsamda çalıştırılması",
      "Dokümantasyonun tamamlanması",
      "Ekiple birlikte kullanım ve hata durumlarının gözden geçirilmesi",
    ],
    fromYou: "Akışın sahibi olacak kişinin belirlenmesi.",
    deliverable: "Çalışan akış, dokümantasyon ve devir notları.",
  },
  {
    name: "İzleme ve iyileştirme",
    summary: "Akışın nasıl çalıştığını izler, gereken yerde güncelleriz.",
    whatHappens: [
      "Hata ve istisna kayıtlarının düzenli gözden geçirilmesi",
      "Değişen süreç veya araçlara göre güncelleme",
      "Onay noktalarının sonuçlara göre yeniden değerlendirilmesi",
    ],
    fromYou: "Süreçteki değişikliklerin ve yeni ihtiyaçların paylaşılması.",
    deliverable: "Güncellenen akış ve değişiklik kayıtları.",
  },
];

export const controlPoints = [
  {
    title: "İnsan onayı noktaları",
    text: "Müşteriye giden mesajlar, para ile ilgili işlemler ve geri alınması zor değişiklikler onaydan geçer. Hangi adımın onay beklediğini birlikte belirleriz.",
  },
  {
    title: "Yazılı kapsam",
    text: "Akışın nerede başlayıp nerede bittiği, neyi yapıp neyi yapmadığı iş başlamadan yazılır. Kapsam dışındaki işler sonraki aşamaya bırakılır.",
  },
  {
    title: "Hata takibi",
    text: "Bir adım başarısız olduğunda kayıt sessizce kaybolmaz; durdurulur ve sorumlu kişiye bildirilir. Hatalar kayıt altında tutulur.",
  },
  {
    title: "Bakım yaklaşımı",
    text: "Süreçler ve araçlar değişir. Akışın kim tarafından, hangi değişiklikte ve nasıl güncelleneceği devir sırasında konuşulur.",
  },
];

export const homeFaqs: Faq[] = [
  {
    question: "Otomasyona nereden başlamalıyız?",
    answer:
      "Ekibinizin her hafta tekrar ettiği ve kuralı tarif edilebilen bir işten. Hangi işin uygun olduğundan emin değilseniz formda “Henüz emin değilim” seçeneğini işaretleyin; keşif görüşmesinde birlikte bakarız.",
    topic: "genel",
  },
  {
    question: "Mevcut araçlarımızı değiştirmemiz gerekir mi?",
    answer:
      "Çoğu durumda hayır. Amaç, zaten kullandığınız araçları birbirine bağlamaktır. Bir aracın akışa bağlanıp bağlanamayacağı keşif aşamasında aracın erişim seçeneklerine bakılarak doğrulanır.",
    topic: "genel",
  },
  {
    question: "Bir proje ne kadar sürer?",
    answer:
      "Süre, sürecin büyüklüğüne, bağlanacak araçlara ve onay adımlarına bağlıdır. Keşiften sonra kapsamı yazılı olarak paylaşır, süreyi bu kapsama göre konuşuruz. Kapsam belirlenmeden süre vermiyoruz.",
    topic: "genel",
  },
  {
    question: "Verilerimiz nasıl kullanılır?",
    answer:
      "Akış yalnızca kapsamda belirlenen verilere, gereken en dar yetkiyle erişir. Hangi verinin nereye gittiği tasarım dokümanında yazılı olarak yer alır. Parola veya gizli anahtar paylaşımını form ya da e-postayla istemeyiz.",
    topic: "genel",
  },
];

/** Synthetic requests for the interactive example. No real personal data. */
export type WorkflowSample = {
  id: string;
  channel: string;
  label: string;
  message: string;
  category: string;
  agentNote: string;
  outcome: "İnsan onayına hazır" | "Takip görevi hazır";
  outcomeDetail: string;
};

export const workflowSamples: WorkflowSample[] = [
  {
    id: "teklif",
    channel: "Web formu",
    label: "Teklif talebi",
    message:
      "“Ekibimizin haftalık satış raporunu otomatikleştirmek istiyoruz. Bu konuda görüşebilir miyiz?”",
    category: "Satış fırsatı",
    agentNote: "Zorunlu alanlar tam. Talep raporlama hizmetiyle eşleşti.",
    outcome: "Takip görevi hazır",
    outcomeDetail: "CRM kaydı taslağı ve satış ekibi için takip görevi oluşturuldu.",
  },
  {
    id: "kargo",
    channel: "Destek e-postası",
    label: "Kargo gecikmesi",
    message: "“Siparişim üç gündür kargoya verilmedi, durumunu öğrenebilir miyim?”",
    category: "Teslimat sorunu",
    agentNote: "Sipariş durumu bilgi kaynağında bulundu. Yanıt taslağı yazıldı.",
    outcome: "İnsan onayına hazır",
    outcomeDetail: "Yanıt taslağı destek ekibinin onay kuyruğunda bekliyor.",
  },
  {
    id: "adres",
    channel: "Sipariş olayı",
    label: "Eksik adres",
    message: "Yeni sipariş: teslimat adresinde posta kodu alanı boş.",
    category: "Operasyon kontrolü",
    agentNote: "Adres eksik. Müşteriye bilgi mesajı taslağı hazırlandı.",
    outcome: "İnsan onayına hazır",
    outcomeDetail: "Sipariş kontrol listesine alındı; mesaj taslağı operasyon onayında.",
  },
];
