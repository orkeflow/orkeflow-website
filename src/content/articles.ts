import type { Article, ArticleTopic } from "./types";

export const topicLabels: Record<ArticleTopic, string> = {
  baslangic: "Başlangıç",
  kavramlar: "Kavramlar",
  planlama: "Planlama",
};

const allArticles: Article[] = [
  {
    slug: "hangi-isler-otomasyona-uygundur",
    title: "Hangi işler otomasyona uygundur?",
    summary:
      "Bir işin otomasyona uygun olup olmadığını anlamak için dört soru: ne sıklıkla tekrar ediyor, kuralı yazılabiliyor mu, girdisi nereden geliyor ve hata olursa ne kaybedilir?",
    topic: "baslangic",
    status: "published",
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: "Otomasyon konuşmaları genellikle araçlarla başlar: hangi yazılım, hangi bağlantı, hangi yapay zekâ modeli. Oysa ilk soru daha basittir: bu iş, bir makinenin her seferinde aynı biçimde yapabileceği kadar net mi? Bu yazıda bir işi otomasyona aday yapan özellikleri ve aday olmaktan çıkaran işaretleri somut örneklerle ele alıyoruz.",
      },
      { type: "h2", id: "tekrar", text: "1. İş ne sıklıkla tekrar ediyor?" },
      {
        type: "p",
        text: "Ayda bir kez yapılan ve her seferinde farklı ilerleyen bir iş için otomasyon kurmak, çoğu zaman işi elle yapmaktan daha fazla emek ister. Buna karşılık her gün onlarca kez yapılan küçük bir iş, tek tek bakıldığında önemsiz görünse de toplamda ekibin haftasından ciddi bir pay alabilir.",
      },
      {
        type: "p",
        text: "Örneğin destek kutusuna gelen her e-postayı okuyup “teslimat”, “iade” veya “ürün sorusu” diye etiketlemek tek seferde bir dakika sürebilir. Ama günde yüz e-posta geliyorsa bu, her gün yaklaşık bir buçuk saatlik bir iştir. Tekrar sıklığı yüksek ve her seferinde benzer biçimde yapılan işler iyi bir başlangıç noktasıdır.",
      },
      { type: "h2", id: "kural", text: "2. Kuralı yazılabiliyor mu?" },
      {
        type: "p",
        text: "İşi yapan kişiye “bunu nasıl yapıyorsun?” diye sorduğunuzda alacağınız yanıt, otomasyonun ne kadar kolay olacağını büyük ölçüde belirler. “Formda şirket adı boşsa kaydı ayırıyorum, doluysa CRM'de arıyorum” gibi bir yanıt, doğrudan kurala çevrilebilir.",
      },
      {
        type: "p",
        text: "“Duruma göre karar veriyorum” yanıtı ise iki şeyden birini gösterir: ya kurallar henüz yazılmamıştır ya da iş gerçekten deneyime dayalı bir yargı gerektiriyordur. İlk durumda süreç önce netleştirilir. İkinci durumda yapay zekâ ajanı bir öneri hazırlayabilir, ancak son karar insanda kalmalıdır.",
      },
      {
        type: "note",
        title: "Pratik bir test",
        text: "İşi yeni başlayan bir çalışana yazılı bir talimatla devredebiliyor musunuz? Devredebiliyorsanız, büyük olasılıkla bir akışa da devredebilirsiniz.",
      },
      { type: "h2", id: "girdi", text: "3. Girdisi nereden geliyor?" },
      {
        type: "p",
        text: "Otomasyonun başlayabilmesi için işin girdisinin dijital ve erişilebilir olması gerekir. Bir formdan, e-postadan, bir tablodan veya bir yazılımın kaydından gelen bilgi akışa alınabilir. Telefonda konuşulup bir kâğıda not edilen bilgi ise önce dijital bir kanala taşınmalıdır.",
      },
      {
        type: "p",
        text: "Girdinin yapısı da önemlidir. Alanları belli bir form, serbest metinli bir e-postaya göre daha kolay işlenir. Serbest metin işlenemez demek değildir; burada yapay zekâ ajanları devreye girer ve metni okuyup anlamlı alanlara ayırabilir. Ancak bu adımın hata payı olduğu için sonucun bir kontrol noktasından geçmesi gerekir.",
      },
      { type: "h2", id: "risk", text: "4. Hata olursa ne kaybedilir?" },
      {
        type: "p",
        text: "Her otomasyon zaman zaman hata yapar: beklenmedik bir veri biçimi, eksik bir alan, bağlı bir aracın geçici olarak yanıt vermemesi. Önemli olan, hatanın sonucunun ne olduğudur.",
      },
      {
        type: "ul",
        items: [
          "Yanlış etiketlenen bir destek talebi, doğru ekibe birkaç dakika geç ulaşır. Bu hata kolayca düzeltilir.",
          "Yanlış tutarla kesilen bir fatura veya müşteriye yanlışlıkla gönderilen bir e-posta geri alınması zor sonuçlar doğurur.",
          "Silinen bir kayıt, yedek yoksa hiç geri gelmeyebilir.",
        ],
      },
      {
        type: "p",
        text: "Hatanın maliyeti düştükçe otomasyon daha bağımsız çalışabilir. Maliyet yükseldikçe akışa insan onayı eklenir. Bu, otomasyonun değerini azaltmaz: işin hazırlık kısmı otomatik yapılır, karar kısmı insanda kalır.",
      },
      { type: "h2", id: "aday-olmayanlar", text: "Otomasyona henüz hazır olmayan işler" },
      {
        type: "p",
        text: "Bazı işler otomasyon için iyi bir aday gibi görünür ama önce başka bir adım gerektirir. Aşağıdaki işaretlerden biri varsa, otomasyondan önce süreci netleştirmek daha doğru olur:",
      },
      {
        type: "ul",
        items: [
          "Aynı iş farklı kişiler tarafından farklı biçimlerde yapılıyor.",
          "İşin sahibi belli değil; sorun çıktığında kimin ilgileneceği bilinmiyor.",
          "Süreç yakın zamanda değişecek, örneğin yeni bir yazılıma geçiliyor.",
          "Girdiler büyük ölçüde kâğıt üzerinde veya kişisel hesaplarda tutuluyor.",
        ],
      },
      { type: "h2", id: "sonuc", text: "Nereden başlamalı?" },
      {
        type: "p",
        text: "Ekibinizden haftalık işlerini listelemesini isteyin ve her işin yanına dört soruya kısa yanıt yazın: ne sıklıkla, kuralı yazılı mı, girdisi nereden, hata olursa ne olur. Sık tekrar eden, kuralı net, girdisi dijital ve hata maliyeti düşük işler ilk pilot için en uygun adaylardır.",
      },
      {
        type: "p",
        text: "Bu liste aynı zamanda bir otomasyon projesine başlarken elinizdeki en değerli belgedir. Bir ajansla veya kendi ekibinizle çalışın, konuşmayı araçlardan değil bu listeden başlatmak hem kapsamı hem de beklentiyi netleştirir.",
      },
    ],
    related: ["yapay-zeka-ajani-ve-kural-tabanli-otomasyon", "otomasyondan-once-neyi-netlestirmelisiniz"],
    relatedServices: ["surec-danismanligi", "is-akisi-otomasyonu"],
  },
  {
    slug: "yapay-zeka-ajani-ve-kural-tabanli-otomasyon",
    title: "Yapay zekâ ajanı ile kural tabanlı otomasyon arasındaki fark",
    summary:
      "Kural tabanlı otomasyon aynı girdiye her seferinde aynı yanıtı verir; yapay zekâ ajanı serbest metni yorumlayabilir ama sonucu kontrol gerektirir. Hangisinin ne zaman kullanılacağı, işin girdisine ve hata maliyetine bağlıdır.",
    topic: "kavramlar",
    status: "published",
    readingMinutes: 7,
    body: [
      {
        type: "p",
        text: "“Yapay zekâ ile otomasyon” ifadesi iki farklı yaklaşımı bir arada anlatır. Birincisi kural tabanlı otomasyondur: önceden yazılmış koşullara göre çalışan akışlar. İkincisi yapay zekâ ajanlarıdır: metni okuyup yorumlayabilen, belirli bir amaç için hangi adımı atacağına karar verebilen yazılımlar. Çoğu gerçek iş akışında ikisi birlikte kullanılır. Farkı anlamak, doğru beklentiyi kurmanın ilk adımıdır.",
      },
      { type: "h2", id: "kural-tabanli", text: "Kural tabanlı otomasyon nasıl çalışır?" },
      {
        type: "p",
        text: "Kural tabanlı bir akış “eğer şu olursa, şunu yap” mantığıyla çalışır. Bir teklif onaylandığında müşteri kaydı açılır. Bir formda e-posta alanı boşsa kayıt kontrol listesine düşer. Her ayın ilk günü belirli bir rapor hazırlanır.",
      },
      {
        type: "p",
        text: "Bu yaklaşımın en güçlü yanı öngörülebilir olmasıdır. Aynı girdi her seferinde aynı sonucu verir. Ne yaptığını açıklamak kolaydır ve bir hata olduğunda nedenini bulmak da kolaydır. Zayıf yanı ise esnek olmamasıdır: kuralı yazılmamış bir durumla karşılaştığında akış ya durur ya da yanlış yola girer.",
      },
      { type: "h2", id: "ajan", text: "Yapay zekâ ajanı neyi farklı yapar?" },
      {
        type: "p",
        text: "Yapay zekâ ajanı, kuralı önceden yazılması zor olan işlerde devreye girer. En tipik örnek serbest metindir. Müşterinin “siparişim hâlâ gelmedi, bu arada faturayı da şirket adına kesebilir misiniz?” diye yazdığı bir e-postada iki ayrı talep vardır. Bir kural bunu yakalamakta zorlanır; bir ajan ise metni okuyup iki talebi ayırabilir ve her birini ilgili yere yönlendirebilir.",
      },
      {
        type: "p",
        text: "Ajanın esnekliği, sonucunun her zaman aynı olmayacağı anlamına da gelir. Aynı e-postayı iki kez okuduğunda küçük farklarla iki farklı özet çıkarabilir. Bu nedenle ajanlarla kurulan akışlarda iki şey önemlidir: ajanın neye bakabileceğinin sınırlanması ve sonucunun hangi noktada insan tarafından kontrol edileceğinin belirlenmesi.",
      },
      {
        type: "compare",
        columns: ["Kural tabanlı otomasyon", "Yapay zekâ ajanı"],
        rows: [
          ["Girdi", "Alanları belli veri: form, tablo, sistem kaydı", "Serbest metin, belge, karışık içerik"],
          ["Sonuç", "Aynı girdiye her seferinde aynı sonuç", "Bağlama göre değişebilen öneri"],
          ["Açıklanabilirlik", "Hangi kuralın çalıştığı görülür", "Gerekçe istenebilir ama kontrol gerekir"],
          ["Uygun iş", "Aktarım, kontrol, zamanlanmış görevler", "Sınıflandırma, özetleme, taslak hazırlama"],
          ["Kontrol", "Kural dışı durumlar listeye düşer", "Önemli çıktılar insan onayından geçer"],
        ],
      },
      { type: "h2", id: "birlikte", text: "İkisi bir akışta nasıl birlikte çalışır?" },
      {
        type: "p",
        text: "Bir destek talebinin yolculuğunu düşünelim. Talep e-postayla gelir ve kurallı bir adım onu akışa alır. Ajan metni okur, konusunu belirler ve sipariş numarasını ayırır. Kurallı bir adım sipariş numarasıyla sipariş sistemini sorgular. Ajan bulunan bilgiye dayanarak bir yanıt taslağı hazırlar. Taslak, destek ekibinin onay kuyruğuna düşer. Ekip onayladığında kurallı bir adım yanıtı gönderir ve talebi kapatır.",
      },
      {
        type: "p",
        text: "Bu akışta ajan yalnızca yorum gerektiren iki adımda çalışır: metni anlamak ve taslak yazmak. Veri çekmek, kayıt güncellemek ve e-posta göndermek gibi adımlar kurallıdır. Böylece akışın büyük kısmı öngörülebilir kalır; esneklik yalnızca gerçekten gerektiği yerde kullanılır.",
      },
      {
        type: "note",
        title: "Sık yapılan bir hata",
        text: "Her adımı ajana bırakmak. Bir tablodaki iki sütunu toplamak için yapay zekâ kullanmak hem gereksiz hem de hata riskini artırır. Hesaplama, aktarım ve kontrol gibi adımlar kurallı kalmalıdır.",
      },
      { type: "h2", id: "nasil-secilir", text: "Hangisini seçmeli?" },
      {
        type: "p",
        text: "Bir adımı tasarlarken şu soruyu sorun: bu adımın doğru sonucunu bir kural olarak yazabilir miyim? Yazabiliyorsanız kural tabanlı otomasyon daha güvenilir, daha ucuz ve daha kolay sürdürülebilir bir seçimdir. Yazamıyorsanız, örneğin girdi serbest metinse ya da karar birden fazla belirsiz işarete dayanıyorsa, ajan bir öneri hazırlayabilir.",
      },
      {
        type: "p",
        text: "Ardından ikinci soruyu sorun: bu önerinin yanlış olması neye mal olur? Düşük maliyetli hatalarda ajanın önerisi doğrudan uygulanabilir ve sonuçlar düzenli olarak gözden geçirilir. Yüksek maliyetli hatalarda öneri bir insanın onayına gider. Bu iki soru, akışın hangi kısmının nasıl kurulacağını büyük ölçüde belirler.",
      },
    ],
    related: ["hangi-isler-otomasyona-uygundur", "otomasyondan-once-neyi-netlestirmelisiniz"],
    relatedServices: ["yapay-zeka-ajanlari", "is-akisi-otomasyonu"],
  },
  {
    slug: "otomasyondan-once-neyi-netlestirmelisiniz",
    title: "Bir iş akışını otomatikleştirmeden önce neyi netleştirmelisiniz?",
    summary:
      "Otomasyon projeleri çoğu zaman teknik nedenlerle değil, belirsiz kalan sahiplik, istisna ve başarı tanımları yüzünden yavaşlar. Başlamadan önce yazılı hâle getirilmesi gereken yedi konu.",
    topic: "planlama",
    status: "published",
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: "Bir süreci otomatikleştirmeye karar verdiğinizde ilk iş, sürecin bugün nasıl işlediğini yazılı hâle getirmektir. Bu adım çoğu zaman atlanır; çünkü süreç ekip tarafından “zaten bilinir”. Oysa otomasyon, ekibin kafasındaki örtük bilgiyi açık kurallara çevirmeyi gerektirir. Aşağıdaki yedi konu netleşmeden başlayan projeler genellikle yolun ortasında bu sorulara geri döner.",
      },
      { type: "h2", id: "baslangic-bitis", text: "1. Akış nerede başlıyor, nerede bitiyor?" },
      {
        type: "p",
        text: "“Satış sürecini otomatikleştirelim” bir hedef değil, bir alan adıdır. Akışın başlangıcını bir olay olarak tanımlayın: “web formu gönderildiğinde”. Bitişini de bir sonuç olarak tanımlayın: “CRM'de kayıt açılmış ve bir temsilciye görev atanmış olduğunda”. Bu iki nokta arasındaki her şey kapsamdır; dışında kalan her şey sonraki aşamadır.",
      },
      { type: "h2", id: "sahiplik", text: "2. Akışın sahibi kim?" },
      {
        type: "p",
        text: "Akış bir hata verdiğinde kim haberdar olacak? Bir kural değişmesi gerektiğinde kim karar verecek? Akışın sahibi teknik bir kişi olmak zorunda değildir, ama süreci tanıyan ve karar verebilen biri olmalıdır. Sahibi olmayan otomasyonlar, ilk sorunla birlikte sessizce kullanılmaz hâle gelir.",
      },
      { type: "h2", id: "girdiler", text: "3. Girdiler hangi biçimde geliyor?" },
      {
        type: "p",
        text: "Akışa giren her bilginin kaynağını ve biçimini listeleyin. Form alanları mı, e-posta metni mi, bir tablodaki satırlar mı? Zorunlu olan ve isteğe bağlı olan alanlar hangileri? Eksik bilgiyle gelen bir kayıt ne olacak? Bu liste, akışın kontrol adımlarının temelini oluşturur.",
      },
      { type: "h2", id: "istisnalar", text: "4. İstisnalar neler?" },
      {
        type: "p",
        text: "Ekibinize “bu işte en çok neyle uğraşıyorsunuz?” diye sorun. Yanıt genellikle istisnalardır: iki kez gönderilen form, yanlış e-posta adresi, sistemde zaten bulunan müşteri, iki farklı ekibi ilgilendiren talep. Her istisna için üç seçenekten birini belirleyin:",
      },
      {
        type: "ol",
        items: [
          "Akış istisnayı kendi çözer (örneğin tekrar eden kaydı birleştirir).",
          "Akış kaydı durdurur ve bir kişiye bildirir.",
          "İstisna bu aşamada kapsam dışıdır ve elle ele alınmaya devam eder.",
        ],
      },
      { type: "h2", id: "onay", text: "5. İnsan onayı nerede gerekli?" },
      {
        type: "p",
        text: "Müşteriye giden mesajlar, para ile ilgili işlemler ve geri alınması zor değişiklikler için onay noktası belirleyin. Onay adımı akışı yavaşlatmaz; hazırlık işini otomatik yaptığı için karar veren kişinin önüne yalnızca kontrol edilecek bilgi gelir. Pilot süresince onay noktalarını fazla tutmak, sonradan azaltmaktan daha güvenlidir.",
      },
      { type: "h2", id: "erisim", text: "6. Hangi araçlara, hangi yetkiyle erişilecek?" },
      {
        type: "p",
        text: "Akışın bağlanacağı her araç için erişim yöntemini ve gereken en dar yetkiyi belirleyin. Bir rapor akışının yalnızca okuma yetkisine ihtiyacı varsa yazma yetkisi verilmemelidir. Erişim bilgileri hiçbir zaman e-postayla veya bir formla paylaşılmamalı, güvenli bir yöntemle tanımlanmalıdır.",
      },
      {
        type: "note",
        title: "Keşifte doğrulanacak konu",
        text: "Bir aracın akışa bağlanıp bağlanamayacağı, aracın sunduğu erişim seçeneklerine bağlıdır. Bunu proje başlamadan önce doğrulamak, ilerleyen haftalarda sürpriz yaşamamanın en kolay yoludur.",
      },
      { type: "h2", id: "basari", text: "7. Başarıyı nasıl anlayacaksınız?" },
      {
        type: "p",
        text: "Pilot bittiğinde akışın işe yarayıp yaramadığına nasıl karar vereceksiniz? Ölçütü baştan belirleyin ve bugünkü durumu kaydedin: haftada kaç talep geliyor, bir talebin CRM'e girmesi ne kadar sürüyor, ayda kaç talep takipsiz kalıyor? Başlangıç değeri olmadan sonradan yapılan karşılaştırma bir tahminden öteye geçmez.",
      },
      { type: "h2", id: "ozet", text: "Kısa kontrol listesi" },
      {
        type: "ul",
        items: [
          "Akışın başlangıç olayı ve bitiş sonucu yazılı.",
          "Akışın sahibi ve hata durumunda haberdar olacak kişi belli.",
          "Girdilerin kaynağı, biçimi ve zorunlu alanları listelenmiş.",
          "Sık görülen istisnalar ve her biri için yapılacak şey belirlenmiş.",
          "İnsan onayı gereken adımlar işaretlenmiş.",
          "Bağlanılacak araçlar ve gereken yetkiler listelenmiş.",
          "Başarı ölçütü ve bugünkü başlangıç değeri kaydedilmiş.",
        ],
      },
      {
        type: "p",
        text: "Bu listeyi doldurmak birkaç saatlik bir çalışmadır. Ama bir otomasyon projesinin en çok zaman kaybettiği yer genellikle tam olarak bu sorulardır.",
      },
    ],
    related: ["hangi-isler-otomasyona-uygundur", "yapay-zeka-ajani-ve-kural-tabanli-otomasyon"],
    relatedServices: ["surec-danismanligi", "entegrasyonlar"],
  },
  {
    slug: "bir-otomasyonun-bakimini-planlamak",
    title: "Bir otomasyonun bakımını planlamak",
    summary: "Taslak: devreye alınan akışların izlenmesi ve güncellenmesi üzerine.",
    topic: "planlama",
    status: "draft",
    readingMinutes: 5,
    body: [
      {
        type: "p",
        text: "Bu yazı taslak durumundadır ve onaylanmadan yayımlanmaz.",
      },
    ],
    related: [],
    relatedServices: [],
  },
];

/** Every article including drafts; use only for editorial tooling. */
export const articlesIncludingDrafts = allArticles;

/** Published articles only: lists, routes, sitemap and related links use this. */
export const articles = allArticles.filter((a) => a.status === "published");

export function getArticle(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}
