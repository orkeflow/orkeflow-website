# Graphify sayfası: etkileşimli grafik görünümü — tasarım

Tarih: 2026-10-07 · Dal: feat/panel-foundation · Durum: onaylandı (tasarım)


## Context
`/panel/graphify` sayfasındaki "Bu sitenin grafiği" bölümü şu an yalnızca `npm run agent:learn`'ün Supabase `memories` tablosuna yazdığı 8 "merkez kavram" metnini gösteriyor (image.png). Kullanıcı bu görünümü istemiyor. İstenen, graphify'ın kendi `graphify-out/graph.html` görünümünün aynısı: vis-network forceAtlas2 grafiği, topluluk renkleri, arama, düğüm bilgisi + komşular yan paneli, topluluk göstergesi (checkbox'lı, "Tümünü seç"), istatistik satırı, hyperedge gölgeleri.

Sorun şu: `graphify-out/` gitignore'da, sadece yerel makinede duruyor (graph.json 1.2 MB, 1016 düğüm, 2415 kenar, 51 topluluk). Panelin bu veriye ulaşabileceği bir yol yok.

Kullanıcının seçimleri:
- Görünüm: graph.html'in aynısı (tam etkileşimli).
- Yaklaşım: kendi bileşenimiz. `agent:learn` grafiği Supabase Storage'a yükler, panel vis-network'ü npm paketi olarak kullanıp graph.html'in düzenini React'te kurar.
- Sayfa: grafik ana içerik olur ve metin listesinin yerine geçer. "Repo hakkında" README kartı altında kalır. Ajan detay sayfasındaki yetenek kartı değişmez.

Sınıflandırma **mimari**. Sonraki adım: writing-plans ile uygulama planı.

## Tasarım

### 1. Veri: kompakt grafik görünümü (`scripts/lib/graph-view.mjs`)
`toGraphView(graph)` saf bir fonksiyon. `graph-summary.mjs` gibi `{nodes, links}` ve `{nodes, edges}` düzenlerinin ikisini de kabul eder ve ham graph.json'ı panelin ihtiyacı olan alanlara indirir:
```
{ builtAt, commit,
  nodes: [{ id, label, community, fileType, sourceFile, degree }],
  edges: [{ from, to, relation, confidence }],          // kopuk uçlar ve self-loop atılır
  communities: [{ id, name, count }],                   // büyükten küçüğe
  hyperedges: [{ label, nodes: [id] }] }                 // graph.graph.hyperedges
```
Derece kenarlardan hesaplanır. `_origin` ve `source_location` gibi gereksiz alanlar atılır, böylece dosya 1.2 MB'tan kabaca 250 KB'a iner.

### 2. Depolama: özel bucket (`supabase/migrations/20261009000100_graphify_graph.sql`)
- `storage.buckets` içine `graphify` eklenir (public = false).
- `storage.objects` üzerinde select policy: `bucket_id = 'graphify' and public.is_internal()`. Bu yardımcı `20261004000100_panel_foundation.sql` içinde zaten var.
- Insert/update policy yok. Yazma işini yalnızca service role (agent:learn) yapar.
- `tests/rls/rls.test.ts` içine şu durum eklenir: iç rol okuyabilir, müşteri rolü okuyamaz.

### 3. Yükleme: `scripts/learn-skill.mjs`
Memories yazıldıktan sonra `toGraphView(graph)` sonucu `graphify` bucket'ına `site/graph.json` olarak yüklenir (`upsert: true`, `application/json`). Text memories olduğu gibi kalır, Graf ajanı "bilmeye" devam eder. Konsol çıktısına "grafik yüklendi (N düğüm)" eklenir.

### 4. Sayfa: `src/app/(panel)/panel/graphify/page.tsx`
- Mevcut sorgulara ek olarak `supabase.storage.from("graphify").download("site/graph.json")` çağrılır. Bu kullanıcının oturumuyla çalışır, yani RLS geçerli olur. Sonuç parse edilip `GraphExplorer`'a prop olarak geçer.
- Sıralama: başlık → "Bu sitenin grafiği" (grafik + yenileme komutları) → "Repo hakkında" (README kartı, mevcut `SkillCard`).
- Grafik yoksa ya da indirme veya parse hatası olursa boş durum gösterilir: "Grafik henüz yüklenmedi", ardından `graphify extract . --code-only` ve `npm run agent:learn` komutları.
- Site skill'inin metin kartı (`siteSkills.map(card)`) bu sayfadan kalkar.

### 5. Saf yardımcılar: `src/lib/graphify/view.ts`
Tipler (`GraphView`, `GraphNode`, …) ve test edilebilir mantık bu dosyada toplanır:
- `communityColor(index)`: graphify'ın paleti (#4E79A7, #F28E2B, …), görünüm aynı kalsın diye.
- `nodeSize(degree, maxDegree)`
- `searchNodes(nodes, query, limit = 20)`: büyük/küçük harf duyarsız, Türkçe locale ile.
- `neighbourIds(edges, id)`
- `convexHull(points)` ve `expandHull`: graph.html'deki monotone chain'in portu.

### 6. Bileşen: `src/components/panel/graphify/graph-explorer.tsx` ("use client")
- `useEffect` içinde `vis-network/standalone` dinamik import edilir (SSR yok). Seçenekler graph.html ile birebir aynı: forceAtlas2Based (-60, 0.005, 120, 0.08, 0.4, avoidOverlap 0.8), stabilization 200 iterasyon, sonra physics kapanır. Altın açı spiral başlangıç pozisyonları kullanılır, `hideEdgesOnDrag`, dot düğümler, continuous kenarlar.
- `afterDrawing` ile hyperedge gölgeleri çizilir (`convexHull` kullanılır).
- Düzen: solda grafik, sağda 280 px yan panel. Yükseklik `75vh`, dar ekranda yan panel grafiğin altına geçer. Kabuk panelin token'larını kullanır (`bg-deep`, `border-rule`, `text-mute`, focus `cyan`). Düğüm renkleri graphify paletinden gelir.
- Yan panel (React state ile, `innerHTML` kullanılmaz, bu yüzden XSS kaçışı gerekmez):
  - Arama: en fazla 20 sonuç. Tıklanınca `network.focus(scale 1.5)` + seçim + bilgi.
  - Düğüm bilgisi: etiket, tür, topluluk, kaynak, derece, komşular. Komşulara tıklanınca odaklanılır.
  - Topluluklar: checkbox'larla gizle/göster, "Tümünü seç" (indeterminate durumu dahil), sayılar.
  - İstatistik: "N düğüm · M kenar · K topluluk".
- Erişilebilirlik: canvas kabı `role="img"` ve istatistikli bir `aria-label` taşır. Arama, komşular ve topluluklar klavyeyle kullanılabilir düğmeler olur.
- Unmount'ta `network.destroy()` çağrılır.

### 7. Bağımlılık
`vis-network` + `vis-data` (Apache-2.0 / MIT çift lisans) `dependencies`'e eklenir. `THIRD_PARTY_NOTICES.md`'ye yeni bir bölüm yazılır ("graph.html düzeni graphify'dan uyarlandı" notu da dahil, graphify Apache-2.0). Kurmadan önce `node_modules/next/dist/docs/` içinden client-only dinamik import rehberine bakılır (AGENTS.md uyarısı).

## Kritik dosyalar
- Yeni: `scripts/lib/graph-view.mjs`, `src/lib/graphify/view.ts`, `src/components/panel/graphify/graph-explorer.tsx`, `supabase/migrations/20261009000100_graphify_graph.sql`
- Değişen: `scripts/learn-skill.mjs`, `src/app/(panel)/panel/graphify/page.tsx`, `package.json`, `THIRD_PARTY_NOTICES.md`
- Yeniden kullanılan: `public.is_internal()`, `requireRole` / `INTERNAL_ROLES`, `createSupabaseServerClient`, `SkillCard`, `graph-summary.mjs`'nin kenar uç çözümü (`nodeId`)

## Testler (TDD)
- `tests/panel/graph-view.test.ts`: `toGraphView` için iki düzen, kopuk kenarlar, derece, topluluk sayıları, hyperedge'ler.
- `tests/graphify/view.test.ts`: renk, boyut, arama, komşular, hull (dejenere durumlar dahil).
- `tests/panel/graphify-page.test.ts`: mock'a `storage.from().download()` eklenir. Grafik varken explorer render edilir, yokken boş durum gösterilir, site metin kartı görünmez, README kartı kalır.
- `tests/rls/rls.test.ts`: bucket okuma izni.

## Doğrulama
1. `npx vitest run` ve `npm run lint` / `tsc` temiz geçmeli.
2. Yerel Supabase'de migration uygulanır, ardından `npm run agent:learn` çalıştırılır. Konsolda "grafik yüklendi" görülür.
3. `npm run dev` → `/panel/graphify` Chrome'da açılır. Grafiğin stabilize olması, aramayla odaklanma, düğüm tıklayınca yan panel ve komşu gezinme, topluluk gizleme ve Tümünü seç, hyperedge gölgeleri ve mobil genişlik kontrol edilir. graph.html ile yan yana karşılaştırılır.
4. Müşteri rolüyle sayfa ve bucket erişiminin reddedildiği görülür.
