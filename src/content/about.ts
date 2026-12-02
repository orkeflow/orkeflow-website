import type { TeamMember } from "./types";

export const aboutIntro =
  "Orkeflow, şirketlerin her gün tekrar ettiği işleri yapay zekâ ajanları, otomasyon ve entegrasyonlarla birbirine bağlı akışlara dönüştüren bir ajanstır. Teknik işi sadeleştirmek ve sürecin kontrolünü ekipte tutmak için çalışırız.";

export const principles = [
  {
    title: "Önce süreç, sonra araç",
    text: "Bir aracı veya modeli seçmeden önce işin bugün nasıl yapıldığını yazarız. Otomasyon, netleşmiş bir sürecin üzerine kurulur.",
  },
  {
    title: "Teknik olanı sadeleştirmek",
    text: "Akışı kullanacak ekibin onu anlaması gerekir. Dokümanlarımız ve anlatımımız teknik olmayan okuyucuya göre yazılır.",
  },
  {
    title: "Kontrol ekipte kalır",
    text: "Ajan önerir, insan karar verir. Hangi adımın onay beklediği, kimin haberdar edildiği ve neyin kapsam dışında olduğu baştan belirlenir.",
  },
  {
    title: "Ölçmeden vaat etmemek",
    text: "Kapsam netleşmeden fiyat, süre veya sonuç rakamı vermeyiz. Başarı ölçütünü pilot öncesinde birlikte belirler, sonucu ona göre değerlendiririz.",
  },
  {
    title: "Küçük başlamak",
    text: "İlk akış, işe yarayıp yaramadığını görebileceğiniz kadar küçük tutulur. Genişleme, pilotun sonuçlarına bakılarak yapılır.",
  },
];

/**
 * Real team members are added here once verified. While the list is empty the
 * team section is not rendered; no names, sizes or biographies are invented.
 */
export const team: TeamMember[] = [
  {
    name: "Seccat Buğra Aygün",
    role: "Kurucu",
    bio: "Orkeflow'u kurdu. İşletmelere yapay zekâ ajanları, iş akışı otomasyonu, sistem entegrasyonları, raporlama, süreç danışmanlığı ve web sitesi hizmeti veriyor. Sistemleri Claude Code ile geliştiriyor. Kurulan her sistemde neyin canlıya çıkacağına kendisi karar veriyor.",
    // Given by the founder on 2026-12-02 (LinkedIn "İletişim bilgileri"); slug is percent-encoded.
    linkedin: "https://www.linkedin.com/in/seccat-bu%C4%9Fra-ayg%C3%BCn-79bb543a1",
  },
];
