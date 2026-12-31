// "İşletmeler için yapay zekâ" guide page. Examples come from our order product (Tezgah Yazılı Sipariş; its
// free-text reading layer was built for the WhatsApp version); no customer counts, durations or prices.

import type { QuestionBlock } from "./types";

export const aiGuideBlocks: QuestionBlock[] = [
  {
    id: "ne-ise-yarar",
    question: "İşletmeler için yapay zekâ ne işe yarar?",
    paragraphs: [
      "Yapay zekâ bir işletmede en çok, serbest yazılmış metni okuyup düzenli bir bilgiye çevirmekte işe yarar: bir müşteri mesajından siparişi çıkarmak, gelen e-postanın konusunu belirlemek, uzun bir yazışmayı özetlemek ya da bir cevabın taslağını hazırlamak. Bu işler kuralla yazılamayacak kadar çeşitlidir, ama her gün tekrar ettiği için bir çalışanın gününü dolduracak kadar da sıktır.",
      "Sipariş ürünümüzün serbest yazılan siparişleri okuyan katmanı bunun somut örneği. Bayi “geçen haftaki yağdan bir de 10 koli” yazdığında hangi ürünü kastettiğini yapay zekâ anlar. Ama ürünün listeden seçilmesi, fiyat, stok ve siparişin onayı yapay zekâya bırakılmaz; bunlar sizin verinize bağlı kurallarla yapılır.",
      "Tipik kullanım alanları şunlardır:",
    ],
    list: [
      "Müşteri ve bayi mesajlarından sipariş, talep ya da şikâyet çıkarmak",
      "Gelen e-postaları konusuna göre ayırıp doğru kişiye yönlendirmek",
      "Sık sorulan sorulara cevap taslağı hazırlamak",
      "Satış ve sipariş verisinden gün sonu ya da hafta sonu özeti yazmak",
    ],
    after: [
      "Genel kural şudur: yapay zekâ anlamayı üstlenir, karar ve rakam kuralda kalır. Girdisi zaten düzenli olan bir iş için, örneğin bir formdan gelen sabit alanlar için, yapay zekâya hiç gerek yoktur; klasik otomasyon daha ucuz ve daha öngörülebilirdir. Sipariş ürünümüz Tezgah Yazılı Sipariş'te ikisi yan yana durur: bayi ürünü ve miktarı düğmeyle seçtiğinde okunacak serbest metin olmaz, yapay zekâ da kullanılmaz. Bayi siparişini yazdığında ise mesajı anlamak için yapay zekâ kullanılabilir.",
    ],
    link: { href: "/tezgah-yazili-siparis", label: "Tezgah Yazılı Sipariş nasıl çalışır?" },
  },
  {
    id: "tek-basina",
    question: "Yapay zekâ hangi işlerde tek başına bırakılmamalı?",
    paragraphs: [
      "Yapay zekâ; fiyat, tarih ve miktar gibi rakam içeren sözlerde, geri alınamayan işlemlerde ve müşteriye doğrudan giden ilk cevaplarda tek başına bırakılmamalıdır. Dil modelleri akıcı yazar, ama yanlış bir rakamı da aynı akıcılıkla yazabilir.",
      "Bu yüzden kurduğumuz sistemlerde rakam içeren serbest cevaplar müşteriye gitmez. Sipariş ürünümüzün serbest metin katmanında yapay zekânın yazdığı bir cevapta rakam varsa o cevap gönderilmez; fiyat, teslim saati ve indirim yalnızca sizin tanımladığınız verilerden gelir. Bayi “tamam, onaylıyorum” yazsa bile sipariş bu cümleyle açılmaz; onay bir düğmeyle verilir.",
      "Geri alınamayan işlemlerde de aynı ilke geçerlidir: para iadesi, sözleşme değişikliği, bir müşteri kaydını silmek ya da toplu mesaj göndermek. Bu adımlarda yapay zekâ bir öneri ya da taslak hazırlar, onayı bir insan verir.",
      "Başlangıçta müşteriye giden her mesajı onaya bağlamak da iyi bir yöntemdir. Sipariş ürünümüzün serbest metinle çalışan kanalında bu bir ayardır: cevaplar panelde taslak olarak bekler, siz Gönder'e bastığınızda gider. Sistemin nasıl cevap verdiğini bir süre gördükten sonra otomatik gönderime geçmek, en baştan güvenmekten çok daha az risklidir.",
    ],
    link: { href: "/claude-ile-is-otomasyonu", label: "Yapay zekâyla kurulan bir otomasyon güvenilir mi?" },
  },
  {
    id: "calisanlar",
    question: "Yapay zekâ çalışanların yerini alır mı?",
    paragraphs: [
      "Bizim kurduğumuz sistemlerde hayır. Yapay zekâ bir çalışanın işindeki tekrar eden okuma ve yazma kısmını üstlenir; kontrol, istisnalar ve müşteriyle ilişki çalışanda kalır.",
      "Sipariş ürünümüz buna iyi bir örnek. Sistem siparişi toplar, stoğu kontrol eder, özeti hazırlar. Ama personel kontrolü açıkken onaylanan her sipariş “Kontrol bekliyor” durumuna düşer; personel panelden ya da Telegram'daki bildirimin düğmeleriyle onaylar, düzeltir ya da sebebiyle reddeder. Bir bayi her zamankinin çok üstünde bir miktar seçerse sistem tahmin yürütmez, önce bayiye sorar. Siparişi gün boyu deftere yazan kişi artık yalnızca dikkat isteyen siparişlere bakar.",
      "Bu tasarım tercihinin sebebi güvenilirlik. Yapay zekâ çoğu durumda doğru çalışır, ama nadiren de olsa hata yapar. Hatayı yakalayacak bir insanın akışta kalması, o nadir hatanın müşteriye ulaşmasını engeller.",
      "Kazanılan zamanın nereye harcanacağı işletmenin kararıdır. Önemli olan, hiçbir aşamada işi tamamen makineye bırakmak zorunda olmamaktır: hangi adımın onaysız ilerleyeceğine, sistemi bir süre izledikten sonra siz karar verirsiniz.",
    ],
  },
  {
    id: "maliyet",
    question: "Yapay zekânın maliyeti neye göre değişir?",
    paragraphs: [
      "Bir yapay zekâ sisteminin maliyeti iki kalemden oluşur: sistemi kurmak ve kullandıkça ödenen model ücreti. Model ücreti, işlenen metnin uzunluğuna ve kullanılan modelin büyüklüğüne göre değişir; sabit bir aylık bedel değildir.",
      "OpenAI ve Anthropic gibi sağlayıcılar, modele giden ve modelden gelen metin miktarı üzerinden ücret alır. Bu yüzden maliyeti belirleyen asıl soru, sistemin günde kaç mesaj işleyeceği ve her mesajda modele ne kadar bilgi gönderileceğidir. Her mesaja bütün ürün kataloğunu eklemekle yalnızca ilgili kısmı göndermek arasında büyük fark vardır.",
      "Maliyeti iki yöntemle düşük tutuyoruz. Birincisi, her işe en büyük modeli koymamak: sipariş ürünümüzün serbest metin katmanında bayinin mesajını anlamak için küçük ve hızlı bir model yeterli. İkincisi, modelin işini daraltmak: fiyat, stok ve onay kuralla yapıldığı için model yalnızca anlamakla uğraşır. Her yapay zekâ çağrısı, harcadığı metin miktarıyla birlikte kaydedilir; böylece maliyet tahmin edilmez, ölçülür.",
      "Kurulum maliyeti ise bağlanacak araçların sayısına, istisnalara ve onay adımlarına bağlıdır. Bunu kapsamı görmeden söylemek doğru olmaz; keşif aşamasından sonra yazılı olarak paylaşırız.",
    ],
    link: { href: "/chatgpt-openai-entegrasyonu", label: "OpenAI önbelleği maliyeti nasıl düşürür?" },
    source: "Kaynak: OpenAI ve Anthropic fiyatlandırma sayfaları (erişim: Kasım 2026).",
  },
  {
    id: "nasil-baslanir",
    question: "Bir işletme yapay zekâ projesine nasıl başlar?",
    paragraphs: [
      "Tek bir işle başlar. En iyi başlangıç işi; her gün tekrar eden, girdisi serbest metin olan ve hatası geri alınabilen bir iştir. Gelen siparişleri ya da e-postaları okumak bu tarife uyar; müşteriye fiyat teklifi yazmak ilk iş için uygun değildir.",
    ],
    ordered: true,
    list: [
      "İşi seçin ve bugün nasıl yapıldığını yazılı hâle getirin: kim yapıyor, girdi nereden geliyor, sonuç nereye gidiyor.",
      "Yapay zekânın neye karar vereceğini, neye karar vermeyeceğini baştan yazın. Rakamlar, onaylar ve geri alınamayan işlemler insan ya da kural tarafında kalsın.",
      "Sistemi önce taslak modunda çalıştırın: yapay zekâ hazırlar, bir kişi kontrol edip gönderir.",
      "Hataları ve düzeltmeleri kaydedin. Sistemin hangi mesajı yanlış anladığını görmeden onu iyileştiremezsiniz.",
      "Kontrol eden kişinin düzeltme ihtiyacı azaldığında, hangi durumların otomatik ilerleyeceğine karar verin.",
    ],
    after: [
      "Sipariş ürünümüzdeki taslak modu, hata kaydı ve personel kontrol adımı bu sıranın ürüne dönüşmüş hâlidir. Her aşamada sizden ne beklendiğini ve ne teslim edildiğini yaklaşım sayfamızda bulabilirsiniz.",
    ],
    link: { href: "/yaklasimimiz", label: "Keşiften iyileştirmeye beş aşama" },
  },
];
