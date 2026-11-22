// WhatsApp Sipariş Asistanı product page. Every rule below is how the live
// product behaves (Projeler/Whatsapp_Siparis_Asistani/README.md). No customer
// counts, setup durations or prices: the owner has not given any.

export type ProductBlock = {
  id: string;
  question: string;
  /** First paragraph answers the question directly. */
  paragraphs: string[];
  list?: string[];
  /** Rendered after the list, when there is one. */
  after?: string[];
  source?: string;
};

export const productBlocks: ProductBlock[] = [
  {
    id: "nedir",
    question: "WhatsApp sipariş otomasyonu nedir?",
    paragraphs: [
      "WhatsApp sipariş otomasyonu, bayilerin ve müşterilerin WhatsApp'tan yazdığı siparişi bir yazılımın okuyup ürün listesiyle eşleştirmesi, özetini onaya sunması ve onaylanan siparişi kayda geçirmesidir. Bayi bir uygulama indirmez, form doldurmaz; her zaman yazdığı gibi yazar.",
      "Orkeflow WhatsApp Sipariş Asistanı, “5 koli spagetti, 2 çuval şeker” gibi serbest yazılmış bir mesajı satırlara ayırır, miktarı ve birimi okur, ürününüzü listenizde bulur. Stok ve bayiye özel iskonto hesaplanır, bayiye bir özet gider. Bayi özetteki Onayla düğmesine bastığında ya da ONAY yazdığında sipariş numaralı olarak kaydedilir ve size anında bildirilir.",
      "Bugün birçok toptancıda bu iş elle yapılıyor: biri mesajları okuyor, siparişi deftere ya da programa geçiriyor, eksik bilgiyi tek tek soruyor. Asistan bu okuma ve yazma kısmını üstlenir. Siparişin doğru olup olmadığına dair son söz yine sizdedir; bunun nasıl işlediği aşağıda anlatılıyor.",
    ],
  },
  {
    id: "adim-adim",
    question: "Bir sipariş adım adım nasıl ilerler?",
    paragraphs: [
      "Bir sipariş, bayinin ilk mesajından toptancının gün sonu özetine kadar altı adımda ilerler. Asistan emin olmadığı hiçbir yerde tahmin yürütmez; soruyu bayiye geri sorar.",
    ],
    list: [
      "Bayi siparişini WhatsApp'tan yazar. Asistan önce yazan numaranın kayıtlı bir bayiye ait olup olmadığını kontrol eder.",
      "Mesaj satırlara ayrılır; her satırın miktarı, birimi ve ürünü bulunur. Yazım hataları ve sizin tanımladığınız eş anlamlılar da eşleşir.",
      "Bir ürün birden fazla seçeneğe uyuyorsa asistan numaralı seçenek sorar. Bayi WhatsApp düğmesine ya da listesine dokunarak seçer.",
      "Stok ve bayiye özel iskonto hesaplanır, fiyatlı bir özet bayiye gider. Fiyatı ya da stoğu girilmemiş ürün özette “eksik” olarak yazılır.",
      "Bayi Onayla'ya bastığında sipariş SP ile başlayan bir numarayla kaydedilir, stoktan düşülür ve size anında bildirim gider.",
      "Gün sonunda o günün siparişlerinin özeti hazırlanır. İptal edilen siparişler bu özete girmez; sipariş olmayan gün özet gönderilmez.",
    ],
    after: [
      "Özetteki Onayla düğmesi, sepetin o anki içeriğine bağlıdır. Bayi özetten sonra bir kalem eklerse eski özetin düğmesi sipariş açmaz; güncel özet yeniden gönderilir. Böylece bayinin görmediği bir sepet onaylanamaz.",
    ],
  },
  {
    id: "yapay-zeka",
    question: "Yapay zekâ siparişte neye karar verir, neye vermez?",
    paragraphs: [
      "Yapay zekâ yalnızca bayinin ne demek istediğini anlar; ürünü seçmez, fiyat vermez, siparişi onaylamaz. Ürünün listeden seçilmesi, fiyat, stok, özet ve onay, sizin girdiğiniz verilere bağlı kurallarla yapılır.",
      "Bu ayrım bilinçli olarak yapıldı. Yapay zekâ “geçen haftaki yağdan bir de 10 koli”, “dünkü siparişim ne oldu” ya da “fiyatlar değişti mi” gibi serbest cümleleri anlamada güçlüdür. Ama bir dil modeli rakam uydurabilir. Sipariş işinde uydurulmuş bir fiyat ya da teslim sözü, müşteriyle yaşanacak bir tartışma demektir.",
      "Bu yüzden yapay zekânın kendi yazdığı serbest cevap yalnızca sohbet ve konu dışı sorularda gider. Bu cevabın içinde bir rakam varsa gönderilmez; asistan fiyat, saat ya da teslim günü sözü veremez. Bayi “tamam, onaylıyorum” gibi bir cümle yazsa bile bu, siparişi tek başına açmaz; özet düğmeyle yeniden gelir ve onay düğmeyle verilir.",
      "Yapay zekâ hizmeti hata verirse ya da kapatılırsa asistan durmaz. Mesajlar kural tabanlı yoldan okunmaya devam eder; yalnızca serbest cümleleri anlama yeteneği azalır.",
    ],
  },
  {
    id: "hata-onleme",
    question: "Yanlış ürün ve yanlış adet nasıl önlenir?",
    paragraphs: [
      "Yanlış siparişi önlemek için asistanın dört kontrolü vardır: emin olmadığı üründe soru sorar, olağan dışı miktarı teyit ettirir, aynı siparişin iki kez açılmasını engeller ve isterseniz her siparişi personelinizin onayına getirir.",
    ],
    list: [
      "Belirsiz ürün: Eşleşme kesin değilse asistan tahmin etmez, numaralı seçenek sorar.",
      "Olağan dışı miktar: Bayi bir üründe daha önce aldığı en büyük miktarın 3 katından fazlasını (ve en az 5 adet fazlasını) yazarsa, özetten önce sorulur: “500 koli yazdınız, daha önce en fazla 50 alındı.” Bayi teyit eder, doğru miktarı yazar ya da kalemi çıkarır. Bayinin o üründe geçmişi yoksa bütün bayilerin geçmişi ölçü alınır.",
      "Mükerrer sipariş: Aynı WhatsApp mesajı bir kez işlenir, aynı sepet iki kez onaylanamaz. Aynı gün aynı içerikli bir sipariş gelirse özette uyarı çıkar.",
      "Personel kontrolü: Bu ayar açıkken (varsayılan olarak açıktır) onaylanan sipariş “Kontrol bekliyor” durumuna düşer. Personeliniz panelden miktarı düzeltir, onaylar ya da sebep yazarak reddeder.",
    ],
    after: [
      "Personel bir miktarı düzelttiğinde bayiye “siz X yazmıştınız” notuyla bilgi gider; bayinin ilk yazdığı miktar da kayıtta kalır. Reddedilen siparişin stoğu geri eklenir. Teyit edilen olağan dışı miktarlar panelde ve size giden bildirimde ayrıca işaretlenir.",
    ],
  },
  {
    id: "gecen-seferki",
    question: "“Geçen seferki gibi” yazılan siparişler nasıl anlaşılır?",
    paragraphs: [
      "Bayi “geçen seferki yağdan 10 koli” yazdığında asistan, o bayinin son 180 gündeki son 10 siparişine bakar; iptal edilen siparişler hesaba katılmaz. Tarife uyan tek bir ürün bulursa onu sepete “geçen siparişinizden: SP-…” notuyla ekler.",
      "Tarife uyan birden fazla ürün varsa bayiye yalnızca o ürünler sorulur; bütün katalog önüne dökülmez. Geçmişte uygun bir ürün yoksa bu açıkça söylenir ve yalnızca tarife uyan ürünler seçenek olarak gösterilir.",
      "Bayi “eski fiyattan olsun” derse fiyat değişmez. Asistan fiyat pazarlığı yapmaz; özete eski ve yeni fiyat notu düşer, size giden bildirime de “bayi eski fiyatı istedi” notu eklenir. Karar sizde kalır.",
      "Bu özellik, düzenli aynı ürünleri alan bayiler için siparişi birkaç kelimeye indirir. Bayinin ürün adını tam hatırlaması gerekmez; sizin de hangi ürünü kastettiğini tahmin etmeniz gerekmez, çünkü sepete eklenen ürün hangi siparişten geldiğini gösteren numarayla birlikte görünür.",
    ],
  },
  {
    id: "panel",
    question: "Toptancı siparişleri nereden takip eder?",
    paragraphs: [
      "Siparişler tek sayfalık bir panelde toplanır. Panelde Özet, Siparişler, Ürünler, Bayiler, Mesaj metinleri ve Firma bilgileri bölümleri vardır. Ürün ve bayi listesini Excel ile toplu yükleyip indirebilirsiniz.",
      "Her onaylanan sipariş size WhatsApp'tan anında bildirilir; gün sonunda da o günün özeti gelir. Bayiye giden mesajların dilini Mesaj metinleri bölümünden kendi üslubunuza göre değiştirebilirsiniz.",
      "Başlangıçta bayiye giden her mesajı sizin onayınıza bağlamak mümkündür. Bu modda asistanın hazırladığı cevaplar panelde taslak olarak bekler ve siz Gönder'e bastığınızda gider. Asistana güvendiğinizde otomatik moda geçilir ve cevaplar doğrudan gider. Size gelen sipariş bildirimi ve gün sonu özeti iki modda da doğrudan gönderilir.",
      "Bir mesaj işlenirken bir sorun çıkarsa asistan çökmez: hata kaydedilir, yöneticiye bildirilir ve panelde “Son hatalar” bölümünde görünür. Her firmanın verisi diğer firmalardan ayrı tutulur.",
    ],
  },
  {
    id: "sinirlar",
    question: "Sipariş asistanı neleri yapmaz?",
    paragraphs: [
      "Asistan sesli mesajı ve fotoğrafı okumaz; böyle bir mesaj geldiğinde bayiden siparişi yazmasını ister. Fiyat, teslim saati ya da indirim sözü vermez, stoğu eksiye düşürmez.",
      "Stok takibi, ürüne stok miktarı girdiğinizde çalışır. Onaylanan sipariş stoktan düşer, iptal edilen siparişin stoğu geri eklenir. Stoğunu boş bıraktığınız ürünlerde stok takibi yapılmaz.",
      "WhatsApp'ın kendi kuralından gelen bir sınır da vardır. İşletme hesapları, son 24 saat içinde kendilerine yazmamış bir numaraya düz mesaj gönderemez. Size giden sipariş bildirimi ve gün sonu özeti bu durumda Meta'nın onayladığı bir şablon mesajla, “Detayı göster” düğmesiyle gelir; düğmeye bastığınızda tam metin gelir.",
      "Bu sınırları baştan yazmamızın sebebi basit: bir sipariş sisteminde en pahalı hata, sistemin yapmadığı bir işi yaptığını sanmaktır.",
    ],
    source: "Kaynak: Meta, WhatsApp Business Platform belgeleri, müşteri hizmeti penceresi (erişim: Kasım 2026).",
  },
  {
    id: "kimin-icin",
    question: "Sipariş asistanı hangi işletmeler için uygundur?",
    paragraphs: [
      "Asistan, bayilerinden ya da market, restoran, mağaza gibi müşterilerinden WhatsApp ile düzenli sipariş alan toptancılar ve dağıtıcılar için tasarlandı. Siparişleriniz telefonda ve WhatsApp'ta dağınık geliyorsa, birinin gün boyu mesaj okuyup siparişi elle yazdığı bir düzeniniz varsa uygundur.",
      "Kurulum için üç şey gerekir: işletmenizin kendi WhatsApp numarası, ürün listeniz ve bayi listeniz. Numara, Meta'nın resmi WhatsApp altyapısı üzerinden bağlanır; her işletme kendi numarasıyla çalışır, bayiler alıştıkları numaraya yazmaya devam eder. Ürün ve bayi listeleri Excel'den yüklenebilir.",
      "Ürünlerinizin eş anlamlılarını (bayilerinizin bir ürüne verdiği farklı adları) girmeniz eşleşmeyi güçlendirir. Kurulumun ne kadar süreceği, bu listelerin ne kadar hazır olduğuna bağlıdır; bunu ilk görüşmede birlikte netleştiririz.",
      "Her işletmeye uymaz. Siparişlerinizin çoğu telefonla sesli geliyorsa ya da her sipariş ayrı bir fiyat pazarlığıyla kapanıyorsa, asistan işin bu kısmını çözmez. Asistan, ürünü ve fiyatı belli olan, yazılı gelen siparişlerde işe yarar. Ürün listeniz henüz hiçbir yerde düzenli tutulmuyorsa ilk adım o listeyi çıkarmaktır; asistan ancak sizin listeniz kadar doğru eşleştirme yapabilir.",
    ],
  },
];
