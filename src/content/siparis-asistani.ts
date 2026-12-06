// Tezgah Yazılı Sipariş product page (formerly "WhatsApp Sipariş Asistanı"; since 2026-12-07 the product runs on
// Telegram with button-only ordering). Every rule below is how the live product behaves
// (Projeler/Whatsapp_Siparis_Asistani: app/menu.py, app/telegram.py, README.md). No customer counts,
// setup durations or prices: the owner has not given any for the site.

import type { QuestionBlock } from "./types";

export const productBlocks: QuestionBlock[] = [
  {
    id: "nedir",
    question: "Tezgah Yazılı Sipariş nedir?",
    paragraphs: [
      "Tezgah Yazılı Sipariş, bayilerinizin ve müşterilerinizin siparişi Telegram'dan, yazı yazmadan, düğmelerle verdiği bir sipariş sistemidir. Her işletmenin kendi Telegram botu olur ve bot işletmenin adını taşır. Bayi botu açar, ürün grubunu, ürünü ve miktarı düğmeyle seçer, sepetini kontrol edip onaylar.",
      "Ürünler ve fiyatlar sizin ürün listenizden gelir. Stok ve bayiye özel iskonto hesaplanır, bayiye fiyatlı bir özet gider. Bayi Onayla düğmesine bastığında sipariş numaralı olarak kaydedilir ve size Telegram'dan anında bildirilir.",
      "Bugün birçok toptancıda sipariş, telefonla ya da mesajla serbest yazılarak geliyor: biri mesajları okuyor, ürün adını tahmin ediyor, siparişi deftere ya da programa geçiriyor. Düğmeli siparişte yanlış okunacak bir yazı yoktur. Bayi yalnızca sizin listenizdeki ürünleri seçebilir. Siparişin doğru olup olmadığına dair son söz yine sizdedir; bunun nasıl işlediği aşağıda anlatılıyor.",
    ],
  },
  {
    id: "adim-adim",
    ordered: true,
    question: "Bir sipariş adım adım nasıl ilerler?",
    paragraphs: [
      "Bir sipariş, bayinin botu ilk açışından sizin onayınıza kadar şu adımlarla ilerler. Bayi hiçbir adımda yazı yazmaz; her şey ekrandaki düğmelerle yapılır.",
    ],
    list: [
      "Bayi botu ilk kez açtığında “Numaramı paylaş” düğmesine bir kez basar. Telegram, bayinin kendi numarasını yalnızca bota iletir; numara bayi listenizdeyse bayi tanınır. Başkasının numarası kabul edilmez.",
      "Ana menüden “Sipariş ver”e basar, ürün grubunu (Yağ, Makarna, Bakliyat gibi) ve ürünü seçer. Her ürünün yanında birimi ve fiyatı yazar.",
      "Miktarı hazır düğmelerden (1, 2, 3, 5, 10, 20) seçer. Başka bir miktar gerekiyorsa ekrandaki rakam tuşlarıyla girer.",
      "Sepeti görür, istemediği kalemi tek dokunuşla çıkarır, başka ürün ekler. “Siparişi tamamla”ya bastığında iskontolu, fiyatlı özet gelir.",
      "Bayi Onayla'ya bastığında sipariş SP ile başlayan bir numarayla kaydedilir, stoktan düşülür ve size düğmeli bir bildirim gider.",
      "Gün sonunda o günün siparişlerinin özeti hazırlanır ve seçtiğiniz yoldan gelir: Telegram, e-posta ya da ikisi. İptal edilen siparişler bu özete girmez.",
    ],
    after: [
      "Özetteki Onayla düğmesi, sepetin o anki içeriğine bağlıdır. Bayi özetten sonra sepeti değiştirirse eski özetin düğmesi sipariş açmaz; güncel özet yeniden gösterilir. Böylece bayinin görmediği bir sepet onaylanamaz.",
    ],
  },
  {
    id: "neden-dugme",
    question: "Siparişte neden yazı yerine düğme kullanılıyor?",
    paragraphs: [
      "Serbest yazılan bir siparişte en sık hata okuma hatasıdır: “3 kl ayç yağ” hangi ayçiçek yağı, “makarna” hangi makarna? Bu belirsizliği bir insan da, bir yazılım da tahminle çözmeye çalışır ve tahmin bazen yanlış çıkar. Düğmeli siparişte bu soru hiç doğmaz, çünkü bayi ürünü sizin listenizden seçer.",
      "Ürünün ilk sürümü, bayilerin WhatsApp'tan serbest yazdığı siparişi yapay zekâyla okuyordu. Telegram sürümünde bu adımı kaldırdık. Ürün ve miktar baştan belli olduğu için siparişte yapay zekânın karar vereceği bir yer kalmadı; fiyat, stok, özet ve onay sizin verinize bağlı kurallarla yapılır.",
      "Bayi yine de bota bir şey yazarsa yazı işleme alınmaz; bot menüyü yeniden gösterir. Ekranın altında her zaman duran “Menü” düğmesi, bayiyi hangi adımda olursa olsun ana menüye getirir. Gezinme ekranları yeni mesaj olarak birikmez, aynı mesajın yerine gelir; sohbet kalabalıklaşmaz.",
      "Düzenli aynı ürünleri alan bayiler için “Son siparişimi tekrarla” düğmesi vardır. Bayinin son siparişi sepete gelir, her kalemin yanında hangi siparişten geldiği yazar; bayi onaylamadan önce kalem çıkarıp ekleyebilir.",
    ],
  },
  {
    id: "hata-onleme",
    question: "Yanlış miktar ve stok sorunu nasıl önlenir?",
    paragraphs: [
      "Ürün düğmeyle seçildiği için yanlış ürün riski en baştan azalır. Geriye miktar ve stok kalır; sistem bunlar için dört kontrol yapar.",
    ],
    list: [
      "Olağan dışı miktar: Bayi bir üründe daha önce aldığı en büyük miktarın 3 katından fazlasını (ve en az 5 adet fazlasını) seçerse, özetten önce sorulur: “Su 0,5 L için 200 koli seçtiniz, daha önce en fazla 20 koli alındı. Doğru mu?” Bayi düğmeyle teyit eder, miktarı değiştirir ya da kalemi çıkarır. Bayinin o üründe geçmişi yoksa bütün bayilerin geçmişi ölçü alınır.",
      "Stok yetmezse: Sistem siparişi kesmez; stoktaki miktarı ya da sizin tanımladığınız alternatif ürünü düğmeyle önerir.",
      "Mükerrer sipariş: Aynı sepet iki kez onaylanamaz. Aynı gün aynı içerikli bir sipariş gelirse özette uyarı çıkar.",
      "Personel kontrolü: Bu ayar açıkken (varsayılan olarak açıktır) onaylanan sipariş “Kontrol bekliyor” durumuna düşer. Siz onaylamadan hazırlığa geçmez.",
    ],
    after: [
      "Reddedilen siparişin stoğu geri eklenir ve bayiye sebebiyle birlikte haber gider. Personel panelde bir miktarı düzelttiğinde bayiye “siz X yazmıştınız” notuyla bilgi gider; bayinin ilk seçtiği miktar da kayıtta kalır.",
    ],
  },
  {
    id: "bildirim",
    question: "Toptancı yeni siparişten nasıl haberdar olur?",
    paragraphs: [
      "Her onaylanan sipariş, sizin belirlediğiniz rapor numarasının Telegram'ına aynı bottan anında bildirilir. Bildirimde sipariş numarası, bayi, kalemler ve toplam tutar yazar. Bu kişinin de botu bir kez açıp numarasını paylaşması yeterlidir; paylaşmadıysa panelde uyarı görürsünüz.",
      "Bildirimin altında üç düğme vardır. Onayla'ya bastığınızda sipariş hazırlığa geçer ve bayiye haber gider. Reddet'e bastığınızda hazır sebepler düğme olarak çıkar (stokta yok, cari hesap nedeniyle, teslimat yapılamıyor, bayiyle görüşülecek); seçtiğiniz sebep bayiye iletilir. Panelde aç düğmesi siparişler sayfasını açar. Karar verildiğinde bildirim güncellenir, aynı siparişe ikinci kez karar verilemez.",
      "Bu düğmelere yalnızca rapor numarasının Telegram hesabı basabilir; bir bayi kendi siparişini onaylayamaz. Panele girmeden, telefondan sipariş onaylamak böylece birkaç saniyelik bir iş olur.",
    ],
  },
  {
    id: "panel",
    question: "Siparişler nereden takip edilir?",
    paragraphs: [
      "Siparişler tek sayfalık bir panelde toplanır. Panelde Özet, Siparişler, Ürünler, Bayiler, Mesaj metinleri ve Firma bilgileri bölümleri vardır. Ürün ve bayi listesini Excel ile toplu yükleyip indirebilirsiniz; ürünlerin “Grup” sütunu, bayinin botta gördüğü grupları belirler.",
      "Panelde botunuzun bağlantısı ve botu başlatan bayi sayısı görünür. Bayilerinize göndermeniz için hazır bir davet mesajı vardır: botun bağlantısı ve üç kısa adım. Bayi listesinde her bayinin yanında bota bağlanıp bağlanmadığı yazar.",
      "Gün sonu raporunun nereye gideceğini Firma bilgileri bölümünden seçersiniz: Telegram, e-posta ya da ikisi. E-posta herhangi bir sebeple gidemezse rapor kaybolmasın diye Telegram'dan da gönderilir.",
      "Bir mesaj işlenirken bir sorun çıkarsa sistem çökmez: hata kaydedilir, yöneticiye bildirilir ve panelde görünür. Her firmanın verisi diğer firmalardan ayrı tutulur.",
    ],
  },
  {
    id: "sinirlar",
    question: "Tezgah Yazılı Sipariş neleri yapmaz?",
    paragraphs: [
      "Sistem serbest yazılmış, sesli ya da fotoğraflı siparişi okumaz; bayi siparişi düğmelerle verir. Fiyat pazarlığı yapmaz, teslim saati ya da indirim sözü vermez, stoğu eksiye düşürmez.",
      "Stok takibi, ürüne stok miktarı girdiğinizde çalışır. Onaylanan sipariş stoktan düşer, iptal edilen siparişin stoğu geri eklenir. Stoğunu boş bıraktığınız ürünlerde stok takibi yapılmaz.",
      "Bayilerinizin telefonunda Telegram olmalıdır. Uygulama ücretsizdir, ama bayilerinizin bir kez kurması ve botu açması gerekir. Bot bayiyi, Telegram hesabının kayıtlı olduğu telefon numarasıyla tanır; bayi listenizdeki numara bu numarayla aynı olmalıdır.",
      "Bu sınırları baştan yazmamızın sebebi basit: bir sipariş sisteminde en pahalı hata, sistemin yapmadığı bir işi yaptığını sanmaktır.",
    ],
  },
  {
    id: "kimin-icin",
    question: "Tezgah Yazılı Sipariş hangi işletmeler için uygundur?",
    paragraphs: [
      "Sistem, bayilerinden ya da market, restoran, mağaza gibi müşterilerinden düzenli sipariş alan toptancılar ve dağıtıcılar için tasarlandı. Siparişleriniz telefonda ve mesajlarda dağınık geliyorsa, birinin gün boyu siparişi okuyup elle yazdığı bir düzeniniz varsa uygundur.",
      "Kurulum için üç şey gerekir: ürün listeniz, bayi listeniz ve işletmenize ait Telegram botu. Botu kurulum sırasında biz açarız; bot işletmenizin adını taşır, bayileriniz Orkeflow adını görmez. Ürün ve bayi listeleri Excel'den yüklenebilir.",
      "Ürünlerinizi gruplara ayırmanız, bayinin aradığını hızlı bulmasını sağlar. Kurulumun ne kadar süreceği, bu listelerin ne kadar hazır olduğuna bağlıdır; bunu ilk görüşmede birlikte netleştiririz.",
      "Her işletmeye uymaz. Her sipariş ayrı bir fiyat pazarlığıyla kapanıyorsa ya da ürün listeniz henüz hiçbir yerde düzenli tutulmuyorsa sistem işin bu kısmını çözmez. Ürün listeniz yoksa ilk adım o listeyi çıkarmaktır; bayi ancak listenizde olan ürünü seçebilir.",
    ],
  },
];
