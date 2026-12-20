import type { ServiceSlug } from "./types";

// Service promo videos in public/media/hizmetler/<slug>.mp4 (poster: .jpg, captions: .vtt).
// Narration: ElevenLabs "Seccat" voice. Caption timings live in the .vtt files.
export type ServiceVideo = {
  slug: ServiceSlug;
  durationSeconds: number;
  uploadDate: string;
  transcript: string[];
};

export const serviceVideos: ServiceVideo[] = [
  {
    slug: "yapay-zeka-ajanlari",
    durationSeconds: 32,
    uploadDate: "2026-11-24T12:00:00+03:00",
    transcript: [
      "Destek kutusuna düşen her e-postayı bugün biri okuyor ve hangi ekibe gideceğine karar veriyor.",
      "Yapay zekâ ajanı bu ilk okumayı sizin belirlediğiniz sınırlar içinde yapar.",
      "Siparişim üç gündür kargoya verilmedi diye yazan müşterinin mesajını teslimat konusu olarak etiketler, sipariş durumunu bulur ve yanıt taslağını hazırlar.",
      "Taslak, ekibinizden biri onaylamadan müşteriye gitmez. Ajanın emin olamadığı talepler de insan kuyruğuna düşer.",
      "Ajanınızı Orkeflow ile birlikte kuralım.",
    ],
  },
  {
    slug: "is-akisi-otomasyonu",
    durationSeconds: 31,
    uploadDate: "2026-11-24T12:00:00+03:00",
    transcript: [
      "Teklif onaylandığında biri müşteri kaydını açıyor, faturalamaya haber veriyor, sonra ekibe ayrıca mesaj atıyor.",
      "İş akışı otomasyonu bu adımları her seferinde aynı sırayla kendisi yürütür.",
      "Teklif onaylandı olarak işaretlenince müşteri bilgileri kontrol edilir, kayıt açılır ve faturalama görevi oluşur.",
      "Eksik bir alan varsa akış durur ve sorumlu kişiye haber verir. Ödeme onayı yine ekibinizde kalır.",
      "Tekrarlanan işinizi Orkeflow ile akışa çevirin.",
    ],
  },
  {
    slug: "entegrasyonlar",
    durationSeconds: 28,
    uploadDate: "2026-11-24T12:00:00+03:00",
    transcript: [
      "Aynı müşteri bir araçta bir adresle, öbür araçta başka bir adresle kayıtlı.",
      "Entegrasyonla araçlarınız birbirine bağlanır ve aynı bilgi her yerde aynı kalır.",
      "E-ticaret panelinize yeni bir sipariş düştüğünde, sipariş muhasebe aracına ve depo listesine aynı alanlarla aktarılır.",
      "Çakışan bir kayıt olursa üzerine yazılmaz, inceleme listesine düşer.",
      "Araçlarınızı Orkeflow ile birbirine bağlayalım.",
    ],
  },
  {
    slug: "raporlama",
    durationSeconds: 27,
    uploadDate: "2026-11-24T12:00:00+03:00",
    transcript: [
      "Her pazartesi sabahı üç ayrı araçtan dosya indirip aynı tabloya yapıştıran biri var.",
      "Raporlama akışı bu veriyi sizin yerinize toplar ve kontrol eder.",
      "Satış, destek ve sipariş kayıtları ortak tanımlarla birleşir, eksik ve tekrar eden satırlar ayrılır, haftalık özet hazırlanır.",
      "Tutarsız bir rakam varsa rapor gönderilmeden önce bir kişiye gider.",
      "Pazartesi raporunu Orkeflow'a bırakın.",
    ],
  },
  {
    slug: "surec-danismanligi",
    durationSeconds: 29,
    uploadDate: "2026-11-24T12:00:00+03:00",
    transcript: [
      "Çoğu şirkette süreç, onu yürüten çalışanların hafızasında duruyor.",
      "Süreç danışmanlığında önce ekibinizle görüşüp bugünkü adımları tek bir haritaya dökeriz.",
      "Her adımın ne sıklıkla tekrarlandığına, kuralının ne kadar net olduğuna ve riskine bakıp otomasyona uygun olanları seçeriz.",
      "Hangi adımın otomatikleşeceğine siz karar verirsiniz. Elinizde önceliklendirilmiş, yazılı bir plan kalır.",
      "İlk adımı Orkeflow ile birlikte atalım.",
    ],
  },
  {
    slug: "web-sitesi-olusturma",
    durationSeconds: 28,
    uploadDate: "2026-11-24T12:00:00+03:00",
    transcript: [
      "Müşteriniz sizi internette arıyor ve güncel bir bilgiye ulaşamıyor.",
      "Telefonda hızlı açılan, işinizi anlatan bir web sitesi kuruyoruz.",
      "Ziyaretçi WhatsApp düğmesine bastığında, hangi sayfadan geldiği bilgisiyle hazır bir mesaj açılır ve ekibinize konusu belli bir konuşma düşer.",
      "Yayına çıkmadan önce her metni ve görseli siz onaylarsınız. Alan adı da sizin adınıza kayıtlı olur.",
      "Sitenizi Orkeflow ile birlikte kuralım.",
    ],
  },
];

export function getServiceVideo(slug: string): ServiceVideo | undefined {
  return serviceVideos.find((v) => v.slug === slug);
}
