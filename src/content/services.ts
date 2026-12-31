import type { Service, ServiceSlug } from "./types";

export const services: Service[] = [
  {
    slug: "yapay-zeka-ajanlari",
    name: "Yapay zekâ ajanları",
    seoTitle: "Yapay Zekâ Ajanı Kurulumu: Adımlar ve Sınırlar",
    seoDescription:
      "Yapay zekâ ajanı kurulumu altı adımda ilerler: iş seçimi, bilgi kaynakları, karar sınırları, taslak modunda deneme, kayıt ve otomatik mod. Son karar sizde.",
    summary:
      "Gelen talepleri okuyan, sınıflandıran ve sizin belirlediğiniz sınırlar içinde bir sonraki adımı başlatan dijital ajanlar.",
    usage:
      "Destek kutusuna düşen e-postayı okuyup konusunu belirler, ilgili ekibe atar ve yanıt taslağını onaya getirir.",
    pipe: { input: "Gelen e-posta", output: "Onaya hazır yanıt taslağı" },
    forWhom: [
      "Gün içinde çok sayıda serbest metinli talep alan satış ve destek ekipleri",
      "Talebin kime ait olduğuna karar vermek için zaman harcayan operasyon ekipleri",
      "Bilgi kaynağı dağınık olduğu için aynı soruyu tekrar tekrar yanıtlayan ekipler",
    ],
    problems: [
      "Her talebi biri okuyup hangi kategoriye girdiğine karar veriyor.",
      "Aynı sorulara benzer yanıtlar her seferinde baştan yazılıyor.",
      "Acil talepler sıradan taleplerin arasında kayboluyor.",
      "Eksik bilgiyle gelen talepler için geri dönüş geç yapılıyor.",
    ],
    examples: [
      {
        input: "Destek e-postası: “Siparişim üç gündür kargoya verilmedi.”",
        process: "Konu teslimat olarak etiketlenir; sipariş durumu bilgi kaynağında aranır.",
        output: "Sipariş durumunu içeren yanıt taslağı, ekip onayını bekler.",
      },
      {
        input: "Web formu: “Ekibimiz için raporlama otomasyonu düşünüyoruz.”",
        process: "Talep satış fırsatı olarak sınıflandırılır; zorunlu alanlar kontrol edilir.",
        output: "CRM kaydı açılır, satış ekibine takip görevi atanır.",
      },
      {
        input: "İç talep: “Geçen ayın iade sayılarını gönderebilir misiniz?”",
        process: "İstenen veri ve dönem belirlenir; ilgili rapor kaynağı bulunur.",
        output: "Hazır rapor bağlantısı veya eksik veri notu talep sahibine iletilir.",
      },
    ],
    humanApproval: {
      intro:
        "Ajan öneri hazırlar; dışarıya giden ya da geri alınması zor her aksiyon için onay noktası belirlenir.",
      points: [
        "Müşteriye gönderilecek yanıtlar ekip onayından geçer.",
        "Ajanın emin olamadığı sınıflandırmalar insan kuyruğuna düşer.",
        "İade, indirim veya sözleşme gibi konular ajanın yetki alanı dışında tutulur.",
      ],
    },
    deliverables: [
      { title: "Süreç haritası", text: "Talep türleri, kararlar ve onay noktalarının yazılı haritası." },
      { title: "Kurulmuş ajan akışı", text: "Sınıflandırma, bilgi kaynağı ve aksiyon adımlarıyla çalışan akış." },
      { title: "Dokümantasyon", text: "Ajanın neye baktığı, neyi yapmadığı ve hata durumunda ne olduğu." },
      { title: "Devir", text: "Ekibinizle birlikte gözden geçirme ve kullanım notları." },
    ],
    relatedScenarios: ["musteri-destegi", "satis-ve-crm"],
    faqs: [
      {
        question: "Ajan müşteriye kendi başına yanıt gönderir mi?",
        answer:
          "Varsayılan olarak hayır. Yanıtlar taslak olarak hazırlanır ve ekibinizden biri onaylar. Hangi durumların onaysız ilerleyebileceğine, pilot sonuçlarına bakarak birlikte karar verilir.",
        topic: "yapay-zeka-ajanlari",
      },
      {
        question: "Ajan hangi bilgileri kullanır?",
        answer:
          "Yalnızca keşifte birlikte belirlediğimiz kaynakları: örneğin sık sorulan sorular dokümanı, sipariş sistemi ya da ürün listesi. Kaynak listesi dokümantasyonda yazılı olarak yer alır.",
        topic: "yapay-zeka-ajanlari",
      },
      {
        question: "Ajan yanlış sınıflandırırsa ne olur?",
        answer:
          "Belirsiz kalan talepler insan kuyruğuna düşecek şekilde tasarlanır. Yanlış sınıflandırmalar kayıt altına alınır ve iyileştirme aşamasında kurallar ya da örnekler güncellenir.",
        topic: "yapay-zeka-ajanlari",
      },
    ],
    guide: [
      {
        id: "ajan-kurulumu",
        question: "Yapay zekâ ajanı kurulumu nasıl yapılır?",
        paragraphs: [
          "Bir yapay zekâ ajanının kurulumu altı adımda ilerler: işi seçmek, ajanın kullanacağı bilgi kaynaklarını belirlemek, karar sınırlarını yazmak, taslak modunda denemek, kayıt ve uyarıları açmak, sonuçlara bakarak otomatik moda geçmek. Teknik kurulum bu adımların yalnızca bir kısmıdır; asıl zamanı işin kurallarını netleştirmek alır.",
        ],
        ordered: true,
        list: [
          "İş seçimi: Ajanın hangi talebi alacağı ve sonunda ne üreteceği tek cümleyle yazılır.",
          "Bilgi kaynakları: Ajanın bakacağı ürün listesi, sık sorulan sorular dokümanı ya da sipariş geçmişi belirlenir. Ajan bu listenin dışına çıkmaz.",
          "Karar sınırları: Ajanın kendi başına yapabilecekleri ve yapamayacakları yazılır. Fiyat, iade ve geri alınamayan işlemler insanda kalır.",
          "Taslak modunda deneme: Ajanın hazırladığı her cevap bir kişinin onayından geçer.",
          "Kayıt ve uyarı: Her yapay zekâ çağrısı ve her hata kaydedilir; bir şey ters giderse sorumlu kişiye bildirim gider.",
          "Otomatik mod: Düzeltme ihtiyacı azaldığında, hangi durumların onaysız ilerleyeceğine birlikte karar verilir.",
        ],
        after: [
          "Yapay zekâ servisi hata verdiğinde ajanın tamamen durmaması da kurulumun parçasıdır. Kurduğumuz sistemlerde böyle bir durumda kural tabanlı yol çalışmaya devam eder; yalnızca serbest cümleleri anlama yeteneği geçici olarak azalır.",
        ],
        link: { href: "/isletmeler-icin-yapay-zeka", label: "Bir işletme yapay zekâ projesine nasıl başlar?" },
      },
      {
        id: "canli-ornek",
        question: "Bir yapay zekâ ajanının ilkeleri gerçek bir üründe nasıl görünür?",
        paragraphs: [
          "Kendi sipariş ürünümüzün ilk sürümü, bayilerin WhatsApp'tan serbest yazdığı siparişi okuyan bir yapay zekâ ajanıydı. Ajan siparişi okur, ürünü listede bulur, belirsiz kalemi numaralı seçenekle sorar ve onaylanan siparişi numaralı olarak kaydederdi.",
          "Ajan tasarımının üç ilkesi bu üründe açıkça görülür. Birincisi, yapay zekâ yalnızca anlar: ürünü seçmek, fiyat, stok ve onay kuralla yapılır. İkincisi, rakam içeren serbest cevap müşteriye gitmez; sistem fiyat ya da teslim sözü veremez. Üçüncüsü, son kontrol personelde kalır: onaylanan sipariş “Kontrol bekliyor” durumuna düşer, personel düzeltir, onaylar ya da reddeder.",
          "Ürünün bugünkü adı Tezgah Yazılı Sipariş. Bayi Telegram'da siparişi düğmelerle ya da yazarak verir. Düğmeli siparişte okunacak serbest metin olmadığı için yapay zekâ kullanılmaz; yazılan siparişi anlamak için kullanılabilir. Bu da bir ajan kararıdır: yapay zekâ, serbest metnin olduğu yerde değer katar. Girdi zaten düzenliyse kural daha ucuz ve daha öngörülebilirdir.",
          "Sizin işinizdeki ajan farklı bir talebi okuyacaktır: bir e-posta, bir form ya da bir destek mesajı. Ama bu ilkeler aynı kalır.",
        ],
        link: { href: "/tezgah-yazili-siparis", label: "Tezgah Yazılı Sipariş'in tüm ayrıntıları" },
      },
    ],
  },
  {
    slug: "is-akisi-otomasyonu",
    name: "İş akışı otomasyonu",
    summary:
      "Her gün aynı sırayla tekrarlanan adımları ve araçlar arasındaki elle aktarımları kurallı akışlara dönüştürüyoruz.",
    usage:
      "Onaylanan teklif geldiğinde müşteri kaydını açar, faturalama ekibine görev oluşturur ve ilgili kanala bilgi düşer.",
    pipe: { input: "Onaylanan teklif", output: "Açılmış kayıt ve görevler" },
    forWhom: [
      "Aynı bilgiyi birden fazla araca elle giren ekipler",
      "Bir işin bir sonraki kişiye geçmesini hatırlatmalarla takip eden yöneticiler",
      "Süreç adımları belli ama uygulaması kişiye göre değişen ekipler",
    ],
    problems: [
      "Bir formdaki bilgi tabloya, oradan başka bir sisteme kopyalanıyor.",
      "İşin sıradaki kişiye geçtiğini haber vermek için ayrıca mesaj atılıyor.",
      "Adımlardan biri unutulduğunda fark edilmesi günler sürüyor.",
      "Aynı kontrol listesi her seferinde elle işaretleniyor.",
    ],
    examples: [
      {
        input: "Teklif durumu “onaylandı” olarak güncellenir.",
        process: "Müşteri bilgileri kontrol edilir; eksik alan varsa sorumluya bildirilir.",
        output: "Müşteri kaydı açılır, faturalama görevi oluşturulur.",
      },
      {
        input: "Yeni çalışan formu doldurulur.",
        process: "Gerekli hesap ve ekipman talepleri ilgili ekiplere ayrılır.",
        output: "Her ekip kendi görevini alır, durum tek listede izlenir.",
      },
      {
        input: "Tedarikçiden fatura e-postası gelir.",
        process: "Ek dosya ayrılır, tutar ve tarih alanları okunur, siparişle eşleştirilir.",
        output: "Eşleşen fatura onay listesine, eşleşmeyen fatura kontrol kuyruğuna düşer.",
      },
    ],
    humanApproval: {
      intro:
        "Kurallı adımlar otomatik ilerler; para, sözleşme veya müşteriyle ilgili kritik kararlar onay adımında bekler.",
      points: [
        "Ödeme ve fatura onayları ekipte kalır.",
        "Kural dışı kalan kayıtlar ayrı bir kontrol listesinde toplanır.",
        "Akışın durduğu her nokta sorumlu kişiye bildirilir.",
      ],
    },
    deliverables: [
      { title: "Süreç haritası", text: "Mevcut adımlar, aktarım noktaları ve otomasyona alınacak kısım." },
      { title: "Kurulmuş akış", text: "Tetikleyici, kontroller ve aksiyonlarla çalışan otomasyon." },
      { title: "Dokümantasyon", text: "Akışın hangi koşulda ne yaptığı ve hatada kimin uyarıldığı." },
      { title: "Devir", text: "Ekibinizle canlı gözden geçirme ve bakım notları." },
    ],
    relatedScenarios: ["e-ticaret", "satis-ve-crm"],
    faqs: [
      {
        question: "Kod bilmeyen bir ekip bu akışları sürdürebilir mi?",
        answer:
          "Akışı ekibinizin nasıl kullanacağı keşifte konuşulur. Basit değişikliklerin ekip tarafından yapılabileceği bir yapı tercih edilir ve hangi değişikliğin teknik destek gerektirdiği dokümanda yazılır.",
        topic: "is-akisi-otomasyonu",
      },
      {
        question: "Bir adım hata verirse akış ne yapar?",
        answer:
          "Hatalı kayıt durdurulur, sorumlu kişiye bildirim gider ve kayıt sessizce kaybolmaz. Hangi hatanın tekrar deneneceği, hangisinin insana gideceği tasarım aşamasında belirlenir.",
        topic: "is-akisi-otomasyonu",
      },
    ],
  },
  {
    slug: "entegrasyonlar",
    name: "Entegrasyonlar",
    summary:
      "Şirketinizin kullandığı araçlar arasında veri bağlantıları kuruyoruz; böylece aynı bilgi her yerde aynı kalıyor.",
    usage:
      "E-ticaret panelindeki siparişi muhasebe aracına ve depo listesine aynı alanlarla aktarır.",
    pipe: { input: "Panelde yeni sipariş", output: "Muhasebe ve depo kaydı" },
    forWhom: [
      "Birbirine bağlı olmayan iki ya da daha fazla araçla çalışan şirketler",
      "Araçlar arasında dışa aktar ve içe aktar yaparak çalışan ekipler",
      "Hangi sistemin doğru bilgiyi tuttuğundan emin olamayan yöneticiler",
    ],
    problems: [
      "Aynı müşteri farklı araçlarda farklı bilgilerle kayıtlı.",
      "Veri, dosya indirilip başka bir yere yüklenerek taşınıyor.",
      "Bir sistemde yapılan değişiklik diğerine geç ya da hiç yansımıyor.",
      "Aktarım sırasında oluşan hatalar ancak bir sorun çıktığında fark ediliyor.",
    ],
    examples: [
      {
        input: "E-ticaret panelinde yeni sipariş oluşur.",
        process: "Sipariş alanları muhasebe aracının beklediği biçime çevrilir.",
        output: "Muhasebe kaydı ve depo hazırlık satırı oluşur.",
      },
      {
        input: "CRM'de müşteri adresi güncellenir.",
        process: "Değişiklik, bağlı araçlardaki aynı müşteri kaydıyla eşleştirilir.",
        output: "Faturalama aracındaki adres güncellenir, değişiklik günlüğe yazılır.",
      },
      {
        input: "Takvimde bir müşteri görüşmesi tamamlanır.",
        process: "Görüşme notu ilgili müşteri kaydıyla eşleştirilir.",
        output: "Not CRM'e eklenir, sonraki adım için görev açılır.",
      },
    ],
    humanApproval: {
      intro:
        "Hangi sistemin hangi alan için esas kaynak olduğu baştan yazılır; çakışan kayıtlar otomatik üzerine yazılmaz.",
      points: [
        "Eşleşmeyen veya çakışan kayıtlar inceleme listesine düşer.",
        "Toplu güncellemeler çalıştırılmadan önce önizleme ile onaylanır.",
        "Silme işlemleri bağlantı üzerinden yapılmaz ya da ayrıca onaylanır.",
      ],
    },
    deliverables: [
      { title: "Veri haritası", text: "Hangi alanın hangi araçtan geldiği ve nereye yazıldığı." },
      { title: "Kurulmuş bağlantı", text: "Tetikleyici, dönüşüm ve hata kontrolüyle çalışan entegrasyon." },
      { title: "Dokümantasyon", text: "Erişim yetkileri, alan eşleşmeleri ve hata durumları." },
      { title: "Devir", text: "Bağlantının nasıl izleneceğine dair ekip notları." },
    ],
    relatedScenarios: ["e-ticaret", "operasyon-ve-raporlama"],
    faqs: [
      {
        question: "Kullandığımız araca bağlanabiliyor musunuz?",
        answer:
          "Bunu keşif aşamasında aracın erişim seçeneklerine bakarak doğrularız. Her araç aynı derecede açık değildir; bağlantının mümkün olup olmadığını ve sınırlarını iş başlamadan önce yazılı olarak paylaşırız.",
        topic: "entegrasyonlar",
      },
      {
        question: "Erişim bilgilerini nasıl paylaşmalıyız?",
        answer:
          "Parola veya gizli anahtarları formda ya da e-postada istemeyiz. Erişim, proje başladığında güvenli bir yöntemle ve mümkün olan en dar yetkiyle ayarlanır.",
        topic: "entegrasyonlar",
      },
    ],
  },
  {
    slug: "raporlama",
    name: "Raporlama",
    summary:
      "Dağınık kaynaklardaki veriyi düzenli olarak topluyor, kontrol ediyor ve ekibinizin okuyacağı rapor akışlarına dönüştürüyoruz.",
    usage:
      "Her pazartesi satış, destek ve sipariş verisini birleştirir, tutarsızlıkları işaretler ve özeti ekibe gönderir.",
    pipe: { input: "Üç ayrı veri kaynağı", output: "Doğrulanmış haftalık özet" },
    forWhom: [
      "Aynı raporu her hafta ya da ay elle hazırlayan ekipler",
      "Rakamların hangi kaynaktan geldiğini açıklamakta zorlanan yöneticiler",
      "Raporu hazırlamaya, yorumlamaktan daha çok zaman ayıran ekipler",
    ],
    problems: [
      "Rapor için birden fazla araçtan dosya indirilip birleştiriliyor.",
      "Aynı ölçüt farklı raporlarda farklı hesaplanıyor.",
      "Rapor hazır olduğunda veri artık güncel olmuyor.",
      "Hatalı veya eksik satırlar rapor gönderildikten sonra fark ediliyor.",
    ],
    examples: [
      {
        input: "Satış, destek ve sipariş araçlarındaki haftalık kayıtlar.",
        process: "Kayıtlar ortak tanımlarla birleştirilir, eksik ve tekrar eden satırlar ayrılır.",
        output: "Haftalık özet ve kontrol edilmesi gereken satırların listesi.",
      },
      {
        input: "Şubelerden gelen günlük satış tabloları.",
        process: "Tablolar aynı biçime çevrilir, beklenen aralık dışındaki değerler işaretlenir.",
        output: "Tek bir günlük tablo ve işaretli değerler için not.",
      },
      {
        input: "Ay sonu masraf kayıtları.",
        process: "Kayıtlar kategorilere ayrılır, önceki ayla karşılaştırılır.",
        output: "Kategori bazlı özet ve açıklama bekleyen kalemler.",
      },
    ],
    humanApproval: {
      intro:
        "Rapor otomatik hazırlanır; dışarıya veya yönetime gitmeden önce kimin kontrol edeceği belirlenir.",
      points: [
        "İşaretlenen tutarsızlıklar rapor gönderilmeden önce bir kişiye gider.",
        "Ölçüt tanımlarındaki değişiklikler ekip onayıyla yapılır.",
        "Özet metni hazırlanırsa yayımlanmadan önce okunur.",
      ],
    },
    deliverables: [
      { title: "Ölçüt sözlüğü", text: "Her rakamın tanımı, kaynağı ve hesaplanma biçimi." },
      { title: "Kurulmuş rapor akışı", text: "Toplama, doğrulama ve paylaşım adımlarıyla çalışan akış." },
      { title: "Dokümantasyon", text: "Veri kaynakları, zamanlama ve kontrol kuralları." },
      { title: "Devir", text: "Raporu okuyacak ekiple birlikte gözden geçirme." },
    ],
    relatedScenarios: ["operasyon-ve-raporlama"],
    faqs: [
      {
        question: "Mevcut tablolarımızdan başlayabilir miyiz?",
        answer:
          "Evet, çoğu rapor akışı bugün kullandığınız tablolardan yola çıkar. Önce hangi rakamın nereden geldiğini birlikte yazarız; otomasyon bu tanımlar üzerine kurulur.",
        topic: "raporlama",
      },
      {
        question: "Rapor hangi araçta görüntülenir?",
        answer:
          "Ekibinizin zaten kullandığı yerde: bir tablo, e-posta özeti veya mevcut bir panel. Yeni bir araç gerekip gerekmediğine keşifte birlikte karar verilir.",
        topic: "raporlama",
      },
    ],
  },
  {
    slug: "surec-danismanligi",
    name: "Süreç danışmanlığı",
    summary:
      "Otomasyona başlamadan önce mevcut süreci birlikte çıkarıyor, hangi adımın otomatikleşmeye uygun olduğunu ve hangisinin insanda kalması gerektiğini belirliyoruz.",
    usage:
      "Ekiple yapılan görüşmelerden süreç haritası çıkarır, otomasyona uygun üç adımı ve beklenen etkisini yazılı plana döker.",
    pipe: { input: "Ekip görüşmeleri", output: "Önceliklendirilmiş otomasyon planı" },
    forWhom: [
      "Neyi otomatikleştireceğinden henüz emin olmayan şirketler",
      "Birden fazla ekibin dokunduğu, sahibi net olmayan süreçler",
      "Bir otomasyon projesine bütçe ayırmadan önce kapsamı görmek isteyen yöneticiler",
    ],
    problems: [
      "Süreç kişilerin hafızasında duruyor, yazılı hâli yok.",
      "Neyin otomatikleştirileceğine dair farklı ekiplerin farklı beklentisi var.",
      "Daha önce denenen bir otomasyon yarım kaldı veya kullanılmadı.",
      "Hangi işin ne kadar zaman aldığı bilinmiyor.",
    ],
    examples: [
      {
        input: "Satış ve operasyon ekipleriyle yapılan görüşmeler.",
        process: "Adımlar, aktarımlar ve bekleme noktaları tek bir haritada birleştirilir.",
        output: "Mevcut süreç haritası ve darboğaz listesi.",
      },
      {
        input: "Darboğaz listesi ve ekiplerin öncelikleri.",
        process: "Her adım tekrar sıklığı, kural netliği ve risk açısından değerlendirilir.",
        output: "Otomasyona uygun, insanda kalacak ve önce netleşmesi gereken adımlar.",
      },
      {
        input: "Önceliklendirilmiş adımlar.",
        process: "Pilot için en küçük anlamlı kapsam seçilir.",
        output: "Pilot kapsamı, gerekli erişimler ve başarı ölçütleri.",
      },
    ],
    humanApproval: {
      intro:
        "Danışmanlık çıktısı bir karar dokümanıdır; hangi adımın otomatikleşeceğine ekibiniz karar verir.",
      points: [
        "Süreç haritası, süreci yürüten kişilerle birlikte doğrulanır.",
        "Önceliklendirme önerisi yönetimin onayına sunulur.",
        "İnsanda kalması önerilen adımlar gerekçesiyle yazılır.",
      ],
    },
    deliverables: [
      { title: "Süreç haritası", text: "Bugünkü adımlar, sorumlular ve aktarım noktaları." },
      { title: "Otomasyon planı", text: "Önceliklendirilmiş adımlar ve her biri için önerilen yaklaşım." },
      { title: "Pilot kapsamı", text: "İlk denenecek akışın sınırları ve başarı ölçütleri." },
      { title: "Devir", text: "Planın ekibinizle birlikte gözden geçirilmesi." },
    ],
    relatedScenarios: ["operasyon-ve-raporlama", "satis-ve-crm"],
    faqs: [
      {
        question: "Danışmanlıktan sonra uygulamayı sizinle yapmak zorunda mıyız?",
        answer:
          "Hayır. Çıktılar, başka bir ekip tarafından da uygulanabilecek açıklıkta hazırlanır.",
        topic: "surec-danismanligi",
      },
      {
        question: "Bu çalışma için ekibimizden ne kadar zaman gerekir?",
        answer:
          "Süreci yürüten kişilerle görüşmeler ve haritanın doğrulanması için zaman ayrılması gerekir. Gereken süre sürecin büyüklüğüne bağlıdır; keşif görüşmesinde birlikte netleştirilir.",
        topic: "surec-danismanligi",
      },
    ],
  },
  {
    slug: "web-sitesi-olusturma",
    name: "Web sitesi oluşturma",
    summary:
      "İşinizi anlatan, telefonda hızlı açılan ve ziyaretçiyi WhatsApp'a, forma ya da sepete yönlendiren modern web siteleri kuruyoruz.",
    usage:
      "İşletmenin ürünlerini ve hizmetlerini tek sayfada anlatır, gelen talepleri form veya WhatsApp üzerinden ekibe iletir.",
    pipe: { input: "Ziyaretçi", output: "Form, WhatsApp mesajı veya sipariş" },
    forWhom: [
      "Web sitesi hiç olmayan ya da yıllardır güncellenmemiş işletmeler",
      "Müşterisi onu internette arayıp bulamayan yerel işletmeler ve toptancılar",
      "Ürünlerini kendi sitesinden satmak isteyen küçük markalar",
    ],
    problems: [
      "Müşteri işletmeyi internette arıyor, güncel bir bilgiye ulaşamıyor.",
      "Mevcut site telefonda yavaş açılıyor veya bozuk görünüyor.",
      "Siteden gelen talepler bir e-posta kutusunda kayboluyor.",
      "Ürün listesi ve fiyatlar her değiştiğinde birinin elle güncellemesi gerekiyor.",
    ],
    examples: [
      {
        input: "Ziyaretçi siteden teklif formunu doldurur.",
        process: "Form bilgileri kontrol edilir ve doğru kişiye yönlendirilir.",
        output: "Satış ekibine bildirim, ziyaretçiye otomatik teşekkür mesajı.",
      },
      {
        input: "Müşteri sitedeki WhatsApp düğmesine basar.",
        process: "Hangi sayfadan geldiği bilgisiyle hazır bir mesaj açılır.",
        output: "Ekibin WhatsApp hattına konusu belli bir konuşma düşer.",
      },
      {
        input: "E-ticaret sitesinde sipariş verilir.",
        process: "Sipariş, stok ve kargo bilgisi ilgili araçlara aktarılır.",
        output: "Müşteriye sipariş onayı, ekibe hazırlanacak sipariş listesi.",
      },
    ],
    humanApproval: {
      intro:
        "Site sizin adınıza konuşur; bu yüzden yayına çıkmadan önce her metni ve görseli siz onaylarsınız.",
      points: [
        "Tasarım taslağı ve metinler yayın öncesi onayınıza sunulur.",
        "Fiyat, kampanya ve iletişim bilgileri sizin verdiğiniz bilgiyle yazılır.",
        "Yayından sonraki büyük değişiklikler de onayınızla canlıya alınır.",
      ],
    },
    deliverables: [
      { title: "Tasarım", text: "İşletmenize ve sektörünüze uygun, telefona öncelik veren sayfa tasarımı." },
      { title: "Site", text: "Hızlı açılan, arama motorlarının okuyabildiği canlı web sitesi." },
      { title: "Talep akışı", text: "Form, WhatsApp veya sepetten gelen talebin ekibe ulaşma yolu." },
      { title: "Devir", text: "Alan adı, barındırma ve içerik güncelleme bilgileriyle teslim." },
    ],
    relatedScenarios: ["e-ticaret", "satis-ve-crm"],
    faqs: [
      {
        question: "Alan adı ve barındırma kimin adına olur?",
        answer:
          "Sizin adınıza. Site ve alan adı işletmenizin mülküdür; teslimde tüm erişim bilgileri size verilir.",
        topic: "web-sitesi-olusturma",
      },
      {
        question: "Mevcut sitemizi yenileyebilir misiniz?",
        answer:
          "Evet. Mevcut içerik ve alan adı korunarak yeni tasarıma taşınabilir; nelerin taşınacağı keşifte birlikte belirlenir.",
        topic: "web-sitesi-olusturma",
      },
      {
        question: "Siteyi otomasyonlarla birlikte kurabilir misiniz?",
        answer:
          "Evet. Siteden gelen talepler, siparişler ve mesajlar mevcut araçlarınıza veya bir yapay zekâ asistanına bağlanabilir.",
        topic: "web-sitesi-olusturma",
      },
    ],
  },
];

// The contact form's "İlgilendiğiniz hizmet" list; the API and lead e-mails read it too.
export const serviceOptions: { value: ServiceSlug | "siparis-asistani" | "emin-degilim"; label: string }[] = [
  { value: "siparis-asistani", label: "Tezgah Yazılı Sipariş" },
  ...services.map((s) => ({ value: s.slug, label: s.name })),
  { value: "emin-degilim", label: "Henüz emin değilim, sizi arayalım" },
];

export function isServiceOption(value: string): boolean {
  return serviceOptions.some((o) => o.value === value);
}

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

export function serviceName(slug: ServiceSlug): string {
  return getService(slug)?.name ?? slug;
}
