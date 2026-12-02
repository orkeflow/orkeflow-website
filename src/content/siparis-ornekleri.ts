// Sample order conversations for the WhatsApp Sipariş Asistanı page.
// Every assistant line is verbatim output of the real product: Projeler/Whatsapp_Siparis_Asistani,
// `python senaryolar.py` (offline, sample catalog veri/ornek_veri.json, run 2026-12-02).
// Dealer names and prices come from that sample catalog, not from a customer.

export type ChatLine = { from: "bayi" | "asistan" | "toptanci"; text: string };
export type OrderExample = { id: string; title: string; note: string; lines: ChatLine[] };

export const orderExamples: OrderExample[] = [
  {
    id: "kisaltmali-mesaj",
    title: "Kısaltmalarla yazılan sipariş",
    note: "Bayi ürün adlarını kısaltarak, tek satırda yazar. Asistan her kalemi listedeki ürünle eşleştirir ve iskontolu özeti gönderir.",
    lines: [
      { from: "bayi", text: "3 kl ayç yağ 5lt, 10 kl mak brg, 2 çvl şeker" },
      {
        from: "asistan",
        text: "Yıldız Market sipariş özeti:\n1. Ayçiçek Yağı 5 L: 3 koli x 1.140 = 3.420 TL\n2. Makarna Burgu 500 g: 10 koli x 390 = 3.900 TL\n3. Toz Şeker 5 kg: 2 çuval x 210 = 420 TL\n\nAra toplam: 7.740 TL\nİskonto (%5): -387 TL\nToplam: 7.353 TL\n\nAşağıdaki düğmeyle onaylayabilir ya da ONAY / İPTAL yazabilirsiniz. Eklemek istediğiniz ürünü de yazabilirsiniz.",
      },
      { from: "bayi", text: "ONAY" },
      {
        from: "asistan",
        text: "Siparişiniz alındı. Sipariş numaranız: SP-261105-001\nToplam: 7.353 TL\nTeşekkür ederiz.\n\nSiparişiniz ekibimizin kontrolünden sonra hazırlanacak. Onaylanınca size haber vereceğiz.",
      },
      {
        from: "toptanci",
        text: "Yeni sipariş: SP-261105-001\nBayi: Yıldız Market\n- Ayçiçek Yağı 5 L: 3 koli\n- Makarna Burgu 500 g: 10 koli\n- Toz Şeker 5 kg: 2 çuval\nToplam: 7.353 TL\nBu sipariş panelde kontrolünüzü bekliyor. Onaylamadan hazırlığa geçmez.",
      },
    ],
  },
  {
    id: "belirsiz-urun",
    title: "Hangi ürün olduğu belli olmayan kalem",
    note: "Listede üç çeşit makarna var. Asistan tahmin etmez, seçenekleri sorar; bayi rakamla seçer.",
    lines: [
      { from: "bayi", text: "5 koli ayçiçk yağ 1 lt\n2 kasa domatez\n4 koli bulgr pilavlik\n3 koli makarna" },
      {
        from: "asistan",
        text: "\"3 koli makarna\" için hangisini kastettiniz? Rakamla cevaplayın:\n1) Makarna Burgu 500 g (koli)\n2) Makarna Fiyonk 500 g (koli)\n3) Makarna Spagetti 500 g (koli)\n0) Bu kalemi çıkar",
      },
      { from: "bayi", text: "1" },
      {
        from: "asistan",
        text: "Bereket Bakkal sipariş özeti:\n1. Ayçiçek Yağı 1 L: 5 koli x 1.320 = 6.600 TL\n2. Domates: 2 kasa x 260 = 520 TL\n3. Bulgur Pilavlık 1 kg: 4 koli x 420 = 1.680 TL\n4. Makarna Burgu 500 g: 3 koli x 390 = 1.170 TL\n\nAra toplam: 9.970 TL\nİskonto (%3): -299,10 TL\nToplam: 9.670,90 TL",
      },
    ],
  },
  {
    id: "olagan-disi-miktar",
    title: "Yanlışlıkla fazla yazılan miktar",
    note: "Bayi bu üründen daha önce en fazla 20 koli almış. 200 koli yazınca asistan özetten önce sorar.",
    lines: [
      { from: "bayi", text: "200 koli su" },
      {
        from: "asistan",
        text: "Su 0,5 L için 200 koli yazdınız, daha önce en fazla 20 koli alındı. Doğru mu? Rakamla cevaplayın ya da doğru miktarı yazın:\n1) Evet, 200 koli doğru\n2) Miktarı değiştireceğim\n0) Bu kalemi çıkar",
      },
      { from: "bayi", text: "20 koli" },
      {
        from: "asistan",
        text: "Akın Toptan sipariş özeti:\n1. Su 0,5 L: 20 koli x 95 = 1.900 TL\n\nAra toplam: 1.900 TL\nİskonto (%10): -190 TL\nToplam: 1.710 TL",
      },
    ],
  },
];
