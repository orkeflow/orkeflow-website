// Claude and OpenAI guide pages. Facts come from how Orkeflow builds and runs
// its own systems: the site and the order assistant are developed with Claude
// Code; the live order assistant reads dealer messages with an OpenAI model
// (Projeler/Whatsapp_Siparis_Asistani/app/yapay_zeka.py). No prices, no customer counts.

import type { QuestionBlock } from "./types";

export const claudeBlocks: QuestionBlock[] = [
  {
    id: "nedir",
    question: "Claude ile iş otomasyonu nedir?",
    paragraphs: [
      "Claude, Anthropic'in geliştirdiği bir yapay zekâ modelidir ve iş otomasyonunda iki farklı rolde kullanılır. Birincisi, bir iş akışının içinde çalışan model olarak: gelen bir e-postayı okumak, bir talebi sınıflandırmak ya da bir yazışmanın özetini çıkarmak. İkincisi, otomasyonu geliştiren yazılım asistanı olarak: Claude Code adlı araçla kodu yazmak, testleri çalıştırmak ve hataları bulmak.",
      "İşletme açısından bu iki rol birbirinden farklıdır. Birincisinde Claude ürünün bir parçasıdır ve her mesajda çalışır; kullandıkça ücreti ödenir. İkincisinde Claude yalnızca yapım aşamasında çalışır; sizin sisteminiz canlıdayken Claude'a bağlı değildir.",
      "Bu ayrım önemli, çünkü “Claude ile otomasyon” denince çoğu zaman yalnızca birincisi akla gelir. Oysa bir işletme için asıl kazanç çoğu zaman ikincisinden gelir: aynı otomasyon daha kısa sürede kurulur, değişiklikler daha hızlı yapılır ve her değişiklik otomatik denemelerden geçer. Hangi rolde kullanılacağı işin kendisine göre seçilir; ikisini birlikte kullanmak da mümkündür.",
    ],
  },
  {
    id: "nasil-kullaniyoruz",
    question: "Orkeflow Claude'u nasıl kullanıyor?",
    paragraphs: [
      "Bu web sitesini, sipariş ürünümüz Tezgah Yazılı Sipariş'i ve kendi iç otomasyonlarımızı Claude Code ile geliştiriyoruz. Claude kodu yazar ve denemeleri çalıştırır; hangi değişikliğin canlıya çıkacağına bir insan karar verir.",
      "Somut bir örnek: bu sitenin kodunu 400'ün üzerinde otomatik deneme korur ve her değişiklikten önce bu denemeler çalıştırılır. Sipariş ürünümüzün kuralları da (olağan dışı miktar kontrolü, mükerrer sipariş engeli, son siparişin tekrarlanması) otomatik denemelerle korunur. Sipariş ürününde denemeler geçmeden yükleme yapılamaz; bir kural yanlışlıkla bozulursa değişiklik canlıya çıkmadan durur.",
      "Sipariş ürünümüzün serbest yazılan mesajları okuyan katmanında kullandığımız model ise OpenAI'nin modelidir. Bunu bilerek ayrı tuttuk: geliştirme aracı ile ürünün içindeki model aynı şirketten olmak zorunda değildir. Her iş için hız, maliyet ve Türkçe metni anlama başarısına bakarak ayrı karar veririz.",
    ],
    link: { href: "/tezgah-yazili-siparis", label: "Tezgah Yazılı Sipariş nasıl çalışır?" },
  },
  {
    id: "claude-mu-chatgpt-mi",
    question: "Claude mu, ChatGPT mi: bir iş akışı için hangisi seçilmeli?",
    paragraphs: [
      "Tek bir doğru cevap yoktur; seçim işe göre yapılır. İki şirketin modelleri de metni anlama, sınıflandırma ve özetleme işlerinde güçlüdür. Farkı genellikle maliyet, hız, cevabın sabit bir biçimde alınabilmesi ve verinin nasıl işlendiğine dair kurallar belirler.",
      "Seçim yaparken baktığımız sorular şunlardır:",
    ],
    list: [
      "Günde kaç mesaj işlenecek ve her mesajda modele ne kadar bilgi gidecek? Bu, maliyeti belirler.",
      "Cevabın ne kadar hızlı gelmesi gerekiyor? Müşteriyle yazışan bir sistemde birkaç saniye fark eder.",
      "Model, cevabı sizin belirlediğiniz sabit bir şemada verebiliyor mu? Sipariş gibi işlerde bu şarttır.",
      "Gerçek mesajlarınızla yapılan denemede hangisi daha az hata yapıyor?",
    ],
    after: [
      "Son sorunun cevabı en önemlisidir ve yalnızca deneyerek bulunur. Bu yüzden modeli sistemin tek bir parçasında tutarız; model değiştirmek gerektiğinde akışın geri kalanına dokunmak gerekmez.",
    ],
    link: { href: "/chatgpt-openai-entegrasyonu", label: "ChatGPT ve OpenAI'yi şirketinize bağlamak" },
  },
  {
    id: "guvenilir-mi",
    question: "Claude Code ile kurulan bir otomasyon güvenilir mi?",
    paragraphs: [
      "Evet, ama güvenilirliği kodu kimin yazdığı değil, nasıl denetlendiği belirler. Yapay zekânın yazdığı kod da insanın yazdığı kod gibi hata içerebilir; fark, hatanın canlıya çıkmadan yakalanıp yakalanmadığındadır.",
      "Bizim kurduğumuz sistemlerde üç kural değişmez. Birincisi, her değişiklikten önce otomatik denemeler çalıştırılır. İkincisi, canlıya alma kararı bir insanda kalır; Claude kodu yazar, ama neyin yayına çıkacağına biz karar veririz. Üçüncüsü, şifreler ve erişim anahtarları kodun içine yazılmaz; yalnızca sunucunun güvenli ayarlarında durur.",
      "Canlıdaki sistem de kendini izler. Sipariş ürünümüzde bir mesaj işlenirken hata çıkarsa sistem çökmez: hata kaydedilir, yöneticiye bildirilir ve panelde görünür. Böylece bir sorun, müşteri şikâyet etmeden önce fark edilir.",
      "Bir otomasyonun güvenilir olup olmadığını anlamak için şunu sorabilirsiniz: bir değişiklik bozulduğunda bunu ilk kim fark eder? Cevap “müşteri” ise, sistemi kim yazmış olursa olsun eksik vardır.",
    ],
    source: "Kaynak: Anthropic, Claude Code belgeleri (erişim: Kasım 2026).",
  },
];

export const openaiBlocks: QuestionBlock[] = [
  {
    id: "ne-demek",
    question: "ChatGPT'yi şirket sistemlerine bağlamak ne demek?",
    paragraphs: [
      "ChatGPT'yi şirket sistemlerine bağlamak, OpenAI'nin modelini bir çalışanın elle kullandığı sohbet ekranından çıkarıp işin kendisinin içine yerleştirmektir. Model arka planda çalışır: WhatsApp'a gelen mesajı, gelen e-postayı ya da bir formu okur ve sonucu doğrudan sizin sisteminize yazar.",
      "Fark basit bir örnekle görülür. Sohbet ekranında bir çalışan müşterinin mesajını kopyalar, ChatGPT'ye yapıştırır, cevabı okur ve sonucu elle bir yere yazar. Entegrasyonda bu kopyala ve yapıştır adımlarının hiçbiri yoktur. Bu, OpenAI'nin işletmeler için sunduğu bağlantı yoluyla (API) yapılır; ücreti sohbet aboneliğinden ayrıdır ve kullandıkça ödenir.",
      "Sipariş ürünümüzün serbest yazılan siparişleri okuyan katmanı bu şekilde çalışır (Telegram sürümünde bayi düğmelerle seçtiği için bu katman devreye girmez). Bayi siparişini yazdığında mesaj, ürün listesiyle birlikte OpenAI modeline gider; model hangi ürünün, kaç adet ve hangi birimle istendiğini sabit bir biçimde geri döner. Ürünün listeden seçilmesi, fiyat ve onay ise modele bırakılmaz, kuralla yapılır.",
    ],
    link: { href: "/tezgah-yazili-siparis", label: "Tezgah Yazılı Sipariş nasıl çalışır?" },
  },
  {
    id: "cevap-kontrolu",
    question: "OpenAI entegrasyonunda modelin cevabı nasıl kontrol altında tutulur?",
    paragraphs: [
      "Modelden serbest bir metin değil, önceden belirlenmiş bir şemaya uyan bir cevap istenir ve bu cevap kullanılmadan önce denetlenir. Şemaya uymayan cevap hiç kullanılmaz.",
      "Bu katmanda model her mesaj için aynı alanları doldurur: bayinin yazdığı satır, aranan ürünü tarif eden kelimeler, miktar, birim ve bayinin geçmiş siparişine atıf yapıp yapmadığı. OpenAI'nin katı şema seçeneği açıktır; buna rağmen gelen cevap sistemimizde ikinci kez kontrol edilir. Bir alan eksik ya da yanlış türdeyse cevap reddedilir.",
      "Model hangi ürünün kastedildiğini tarif eder, ama ürünü listeden kendisi seçmez. Seçim, sizin ürün listeniz ve tanımladığınız eş anlamlılarla kuralla yapılır. Böylece model listede olmayan bir ürün uyduramaz.",
      "Modelin serbest yazdığı cümleler yalnızca sohbet ve konu dışı sorulara cevap olarak kullanılır. Bu cümlelerde bir rakam varsa cevap gönderilmez; fiyat, teslim saati ve indirim yalnızca sizin verinizden gelir.",
    ],
    link: { href: "/claude-ile-is-otomasyonu", label: "Claude mu, ChatGPT mi: hangisi seçilmeli?" },
  },
  {
    id: "veri",
    question: "Şirket verisi OpenAI'ye gönderilince ne olur?",
    paragraphs: [
      "OpenAI'nin işletme bağlantısına (API) gönderilen veriler, şirketin kendi politikasına göre varsayılan olarak model eğitiminde kullanılmaz. Bu, sohbet ekranının ücretsiz sürümünden farklı bir kuraldır ve entegrasyonu tercih etmek için önemli bir sebeptir.",
      "Biz buna iki önlem daha ekliyoruz. Birincisi, yalnızca işin gerektirdiği bilgi gönderilir: sipariş ürünümüzde bu, bayinin mesajı, ürün listesi ve o bayinin siparişine dair gereken bağlamdır. İkincisi, cevabın OpenAI tarafında sonradan erişilmek üzere saklanmaması istenir; bu, her çağrıda açıkça kapatılan bir ayardır.",
      "OpenAI, kötüye kullanımı denetlemek için gelen istekleri sınırlı bir süre tutabilir; bu süre ve koşulları şirketin veri politikasında yazılıdır. Çok hassas veriyle çalışan bir işletme için bu politikayı kurulumdan önce birlikte okumayı öneririz.",
      "Erişim anahtarı yalnızca sunucunun güvenli ayarlarında durur; koda, tarayıcıya ya da bir çalışanın bilgisayarına yazılmaz. Anahtar değiştirilmek istendiğinde sistemin geri kalanına dokunmak gerekmez.",
    ],
    source: "Kaynak: OpenAI, API veri kullanımı ve saklama politikası (erişim: Kasım 2026).",
  },
  {
    id: "onbellek",
    question: "OpenAI önbelleği entegrasyonun maliyetini nasıl düşürür?",
    paragraphs: [
      "OpenAI, bir çağrının başında daha önce gönderilmiş metnin aynısını görürse o kısmı önbellekten okur ve daha düşük ücretle sayar. Maliyeti düşürmenin en etkili yolu, modele giden bilginin sırasını bu kurala göre dizmektir.",
      "Sipariş ürünümüzde her çağrı aynı sırayla kurulur: önce hiç değişmeyen talimat, sonra seyrek değişen ürün listesi, en sonda yalnızca o bayiye ve o mesaja özel bilgi. Böylece çağrının büyük kısmı bir önceki çağrıyla aynı başlar ve önbellekten okunabilir. Talimat değiştiğinde önbellek anahtarının sürümü de değiştirilir.",
      "Her çağrıda kaç parça metnin önbellekten okunduğu, toplam süre ve kaçıncı denemede başarılı olunduğu kaydedilir. Böylece önbelleğin tutup tutmadığı tahmin edilmez, ölçülür.",
      "İkinci yöntem modelin işini küçük tutmaktır. Mesajı anlamak için küçük ve hızlı bir model ve düşük düşünme seviyesi yeterlidir; fiyat, stok ve onay gibi işler zaten kuralla yapıldığı için modele yük bindirmez.",
    ],
    source: "Kaynak: OpenAI, istem önbelleği (prompt caching) belgeleri (erişim: Kasım 2026).",
  },
  {
    id: "cokerse",
    question: "OpenAI hizmeti çökerse otomasyon durur mu?",
    paragraphs: [
      "Doğru kurulmuş bir entegrasyonda durmaz. Model bir yardımcıdır; işin omurgası kuralla çalışır ve model cevap vermediğinde de çalışmaya devam eder.",
      "Sipariş ürünümüzde OpenAI'ye yapılan çağrı en fazla 20 saniye bekler. Cevap gelmezse, hizmet yoğunluk ya da sunucu hatası verirse çağrı bir kez daha denenir. İkinci deneme de başarısız olursa mesaj kural tabanlı yoldan okunur: ürün eşleştirme, miktar ve birim okuma, numaralı seçenek sorma ve onay aynen çalışır. Yalnızca “geçen haftaki yağdan” gibi serbest cümleleri anlama yeteneği o mesaj için azalır.",
      "Her başarısız çağrı kaydedilir, böylece hizmetteki bir sorun fark edilmeden kalmaz. Yapay zekâ katmanı istenirse tek bir ayarla tamamen kapatılabilir; sistem o zaman yalnızca kuralla çalışır. Bir entegrasyon kurarken sorulması gereken soru şudur: model bir saat cevap vermezse müşterim ne görür?",
    ],
  },
];
