import type { ChatLine, OrderExample } from "@/content/siparis-ornekleri";

const who: Record<ChatLine["from"], string> = {
  bayi: "Bayi düğmeye dokunur",
  asistan: "Bot",
  toptanci: "Size gelen bildirim",
};

/** Real assistant conversations, shown as a plain transcript (no screenshots, readable without JS). */
export function OrderExamples({ examples }: { examples: OrderExample[] }) {
  return (
    <section id="ornek-konusmalar" aria-labelledby="ornek-konusmalar-baslik" className="section scroll-mt-24 border-t border-rule">
      <div className="shell grid gap-8 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <h2 id="ornek-konusmalar-baslik" className="t-h2">
            Botla bir sipariş neye benzer?
          </h2>
          <div className="prose-flow mt-6 [&>*]:max-w-[68ch]">
            <p>
              Aşağıdaki üç konuşmada botun ekranları ve düğmeleri birebir sistemin kendi çıktısıdır. Bu
              örneklerde bayi düğmeleri kullanır; her satırda dokunduğu düğme görünür.
            </p>
            <p className="text-[0.9rem] text-mute">
              Bayi adları, ürünler ve fiyatlar deneme listesinden alınmıştır; gerçek bir müşteriye ait değildir.
            </p>
          </div>
        </div>
        <div className="space-y-12 lg:col-span-7">
          {examples.map((example) => (
            <article key={example.id} aria-labelledby={`${example.id}-baslik`}>
              <h3 id={`${example.id}-baslik`} className="t-h3">
                {example.title}
              </h3>
              <p className="measure mt-3 text-soft">{example.note}</p>
              <ol className="mt-6 space-y-3">
                {example.lines.map((line, index) => (
                  <li
                    key={index}
                    className={`max-w-[34rem] rounded-[8px] border border-rule px-4 py-3 ${
                      line.from === "bayi" ? "ml-auto bg-surface" : ""
                    }`}
                  >
                    <p className="t-label">{who[line.from]}</p>
                    <p className="mt-1 whitespace-pre-line text-[0.95rem] text-ink">{line.text}</p>
                    {line.buttons && line.buttons.length > 0 ? (
                      <ul aria-label="Düğmeler" className="mt-3 flex flex-wrap gap-1.5">
                        {line.buttons.map((button) => (
                          <li key={button} className="rounded-[6px] border border-rule bg-surface px-2 py-1 text-[0.8rem] text-soft">
                            {button}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
