// Sample order conversations for the Tezgah Yazılı Sipariş page (Telegram, button-only ordering).
// Every assistant line and button is verbatim output of the real product: Projeler/Whatsapp_Siparis_Asistani,
// `python araclar/telegram_senaryolari.py` (offline, sample catalog veri/ornek_veri.json, run 2026-12-07).
// Dealer names and prices come from that sample catalog, not from a customer. Dealer lines are button presses.

export type ChatLine = { from: "bayi" | "asistan" | "toptanci"; text: string; buttons?: string[] };
export type OrderExample = { id: string; title: string; note: string; lines: ChatLine[] };

export const orderExamples: OrderExample[] = [
  {
    "id": "dugmeli-siparis",
    "title": "Düğmelerle verilen sipariş",
    "note": "Bayi hiç yazı yazmaz: grubu, ürünü ve miktarı seçer, sepeti onaylar. Sipariş numaralı kaydedilir, size düğmeli bildirim gelir.",
    "lines": [
      {
        "from": "asistan",
        "text": "Yıldız Market, ne yapmak istersiniz?",
        "buttons": [
          "🛒 Sipariş ver",
          "🔁 Son siparişimi tekrarla",
          "📋 Siparişlerim"
        ]
      },
      {
        "from": "bayi",
        "text": "🛒 Sipariş ver"
      },
      {
        "from": "asistan",
        "text": "Hangi gruptan sipariş vereceksiniz?",
        "buttons": [
          "Bakliyat ve Pirinç",
          "Makarna",
          "Salça",
          "Sebze",
          "Su ve İçecek",
          "Süt ve Peynir",
          "Yağ",
          "Şeker, Un, Çay",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "Yağ"
      },
      {
        "from": "asistan",
        "text": "Yağ\nÜrün seçin:",
        "buttons": [
          "Ayçiçek Yağı 1 L · koli · 1.320 TL",
          "Ayçiçek Yağı 5 L · koli · 1.140 TL",
          "Mısırözü Yağı 1 L · koli · 1.440 TL",
          "Mısırözü Yağı 5 L · koli · 1.260 TL",
          "Zeytinyağı Riviera 1 L · koli · 3.480 TL",
          "◀ Gruplar",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "Ayçiçek Yağı 5 L · koli · 1.140 TL"
      },
      {
        "from": "asistan",
        "text": "Ayçiçek Yağı 5 L · koli · 1.140 TL\n\nKaç koli?",
        "buttons": [
          "1",
          "2",
          "3",
          "5",
          "10",
          "20",
          "🔢 Başka miktar",
          "◀ Geri",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "3"
      },
      {
        "from": "asistan",
        "text": "✔ 3 koli Ayçiçek Yağı 5 L sepete eklendi.\n\nSepetiniz:\n• Ayçiçek Yağı 5 L: 3 koli",
        "buttons": [
          "➕ Ürün ekle",
          "✅ Siparişi tamamla",
          "🧺 Sepeti düzenle",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "➕ Ürün ekle"
      },
      {
        "from": "asistan",
        "text": "Hangi gruptan sipariş vereceksiniz?",
        "buttons": [
          "Bakliyat ve Pirinç",
          "Makarna",
          "Salça",
          "Sebze",
          "Su ve İçecek",
          "Süt ve Peynir",
          "Yağ",
          "Şeker, Un, Çay",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "Makarna"
      },
      {
        "from": "asistan",
        "text": "Makarna\nÜrün seçin:",
        "buttons": [
          "Makarna Burgu 500 g · koli · 390 TL",
          "Makarna Fiyonk 500 g · koli · 410 TL",
          "Makarna Spagetti 500 g · koli · 390 TL",
          "◀ Gruplar",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "Makarna Burgu 500 g · koli · 390 TL"
      },
      {
        "from": "asistan",
        "text": "Makarna Burgu 500 g · koli · 390 TL\n\nKaç koli?",
        "buttons": [
          "1",
          "2",
          "3",
          "5",
          "10",
          "20",
          "🔢 Başka miktar",
          "◀ Geri",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "10"
      },
      {
        "from": "asistan",
        "text": "✔ 10 koli Makarna Burgu 500 g sepete eklendi.\n\nSepetiniz:\n• Ayçiçek Yağı 5 L: 3 koli\n• Makarna Burgu 500 g: 10 koli",
        "buttons": [
          "➕ Ürün ekle",
          "✅ Siparişi tamamla",
          "🧺 Sepeti düzenle",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "✅ Siparişi tamamla"
      },
      {
        "from": "asistan",
        "text": "Yıldız Market sipariş özeti:\n1. Ayçiçek Yağı 5 L: 3 koli x 1.140 = 3.420 TL\n2. Makarna Burgu 500 g: 10 koli x 390 = 3.900 TL\n\nAra toplam: 7.320 TL\nİskonto (%5): -366 TL\nToplam: 6.954 TL\n\nOnaylamak için \"Onayla\" düğmesine basın.",
        "buttons": [
          "Onayla",
          "İptal",
          "➕ Ürün ekle",
          "🧺 Sepeti düzenle"
        ]
      },
      {
        "from": "bayi",
        "text": "Onayla"
      },
      {
        "from": "asistan",
        "text": "Siparişiniz alındı. Sipariş numaranız: SP-261207-001\nToplam: 6.954 TL\nTeşekkür ederiz.\n\nSiparişiniz ekibimizin kontrolünden sonra hazırlanacak. Onaylanınca size haber vereceğiz.",
        "buttons": [
          "🏠 Ana menü"
        ]
      },
      {
        "from": "toptanci",
        "text": "Yeni sipariş: SP-261207-001\nBayi: Yıldız Market\n- Ayçiçek Yağı 5 L: 3 koli\n- Makarna Burgu 500 g: 10 koli\nToplam: 6.954 TL\nBu sipariş panelde kontrolünüzü bekliyor. Onaylamadan hazırlığa geçmez.",
        "buttons": [
          "✅ Onayla",
          "❌ Reddet",
          "🖥 Panelde aç"
        ]
      }
    ]
  },
  {
    "id": "stok-yetmezse",
    "title": "Stok yetmeyince",
    "note": "Bayi stoktakinden fazlasını seçer. Sistem siparişi kesmez; stoktaki miktarı ya da tanımlı alternatif ürünü düğmeyle önerir.",
    "lines": [
      {
        "from": "asistan",
        "text": "Akın Toptan, ne yapmak istersiniz?",
        "buttons": [
          "🛒 Sipariş ver",
          "🔁 Son siparişimi tekrarla",
          "📋 Siparişlerim"
        ]
      },
      {
        "from": "bayi",
        "text": "🛒 Sipariş ver"
      },
      {
        "from": "asistan",
        "text": "Hangi gruptan sipariş vereceksiniz?",
        "buttons": [
          "Bakliyat ve Pirinç",
          "Makarna",
          "Salça",
          "Sebze",
          "Su ve İçecek",
          "Süt ve Peynir",
          "Yağ",
          "Şeker, Un, Çay",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "Yağ"
      },
      {
        "from": "asistan",
        "text": "Yağ\nÜrün seçin:",
        "buttons": [
          "Ayçiçek Yağı 1 L · koli · 1.320 TL",
          "Ayçiçek Yağı 5 L · koli · 1.140 TL",
          "Mısırözü Yağı 1 L · koli · 1.440 TL",
          "Mısırözü Yağı 5 L · koli · 1.260 TL",
          "Zeytinyağı Riviera 1 L · koli · 3.480 TL",
          "◀ Gruplar",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "Mısırözü Yağı 5 L · koli · 1.260 TL"
      },
      {
        "from": "asistan",
        "text": "Mısırözü Yağı 5 L · koli · 1.260 TL\n\nKaç koli?",
        "buttons": [
          "1",
          "2",
          "3",
          "5",
          "10",
          "20",
          "🔢 Başka miktar",
          "◀ Geri",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "🔢 Başka miktar"
      },
      {
        "from": "asistan",
        "text": "Mısırözü Yağı 5 L\nMiktar: … koli",
        "buttons": [
          "1",
          "2",
          "3",
          "4",
          "5",
          "6",
          "7",
          "8",
          "9",
          "⌫",
          "0",
          "◀ Geri",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "5"
      },
      {
        "from": "asistan",
        "text": "Mısırözü Yağı 5 L\nMiktar: 5 koli",
        "buttons": [
          "1",
          "2",
          "3",
          "4",
          "5",
          "6",
          "7",
          "8",
          "9",
          "⌫",
          "0",
          "✔ Ekle",
          "◀ Geri",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "0"
      },
      {
        "from": "asistan",
        "text": "Mısırözü Yağı 5 L\nMiktar: 50 koli",
        "buttons": [
          "1",
          "2",
          "3",
          "4",
          "5",
          "6",
          "7",
          "8",
          "9",
          "⌫",
          "0",
          "✔ Ekle",
          "◀ Geri",
          "🏠 Ana menü"
        ]
      },
      {
        "from": "bayi",
        "text": "✔ Ekle"
      },
      {
        "from": "asistan",
        "text": "Mısırözü Yağı 5 L için stokta 40 koli var, siz 50 koli istediniz.\n1) Stoktaki 40 koli kadarını ekle\n2) Yerine 50 koli Ayçiçek Yağı 5 L (1.140 TL)\n0) Bu kalemi çıkar",
        "buttons": [
          "1) Stoktaki 40 koli kadarını ekle",
          "2) Yerine 50 koli Ayçiçek Yağı 5 L (1.140 TL)",
          "0) Bu kalemi çıkar"
        ]
      },
      {
        "from": "bayi",
        "text": "1) Stoktaki 40 koli kadarını ekle"
      },
      {
        "from": "asistan",
        "text": "Akın Toptan sipariş özeti:\n1. Mısırözü Yağı 5 L: 40 koli x 1.260 = 50.400 TL\n\nAra toplam: 50.400 TL\nİskonto (%10): -5.040 TL\nToplam: 45.360 TL\n\nOnaylamak için \"Onayla\" düğmesine basın.",
        "buttons": [
          "Onayla",
          "İptal",
          "➕ Ürün ekle",
          "🧺 Sepeti düzenle"
        ]
      }
    ]
  },
  {
    "id": "son-siparisi-tekrarla",
    "title": "Son siparişi tekrarlamak",
    "note": "Düzenli aynı ürünleri alan bayi tek düğmeyle son siparişini yeniden sepete koyar, onaylamadan önce düzenleyebilir.",
    "lines": [
      {
        "from": "asistan",
        "text": "Bereket Bakkal, ne yapmak istersiniz?",
        "buttons": [
          "🛒 Sipariş ver",
          "🔁 Son siparişimi tekrarla",
          "📋 Siparişlerim"
        ]
      },
      {
        "from": "bayi",
        "text": "🔁 Son siparişimi tekrarla"
      },
      {
        "from": "asistan",
        "text": "Bereket Bakkal sipariş özeti:\n1. Pirinç Baldo 1 kg: 5 koli x 980 = 4.900 TL (geçen siparişinizden: SP-261204-001)\n2. Domates Salçası 830 g: 2 koli x 1.080 = 2.160 TL (geçen siparişinizden: SP-261204-001)\n\nAra toplam: 7.060 TL\nİskonto (%3): -211,80 TL\nToplam: 6.848,20 TL\n\nOnaylamak için \"Onayla\" düğmesine basın.",
        "buttons": [
          "Onayla",
          "İptal",
          "➕ Ürün ekle",
          "🧺 Sepeti düzenle"
        ]
      },
      {
        "from": "bayi",
        "text": "Onayla"
      },
      {
        "from": "asistan",
        "text": "Siparişiniz alındı. Sipariş numaranız: SP-261207-002\nToplam: 6.848,20 TL\nTeşekkür ederiz.\n\nSiparişiniz ekibimizin kontrolünden sonra hazırlanacak. Onaylanınca size haber vereceğiz.",
        "buttons": [
          "🏠 Ana menü"
        ]
      },
      {
        "from": "toptanci",
        "text": "Yeni sipariş: SP-261207-002\nBayi: Bereket Bakkal\n- Pirinç Baldo 1 kg: 5 koli\n- Domates Salçası 830 g: 2 koli\nToplam: 6.848,20 TL\nBu sipariş panelde kontrolünüzü bekliyor. Onaylamadan hazırlığa geçmez.",
        "buttons": [
          "✅ Onayla",
          "❌ Reddet",
          "🖥 Panelde aç"
        ]
      }
    ]
  }
];
