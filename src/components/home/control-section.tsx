import { controlPoints } from "@/content/home";

export function ControlSection() {
  return (
    <section aria-labelledby="kontrol-baslik" className="border-y border-rule">
      <div className="grid lg:grid-cols-2">
        <div className="bg-surface">
          <div className="control-statement">
            <h2 id="kontrol-baslik" className="t-h2 max-w-[16ch]">
              Ajan önerir. Onay sizin ekibinizde kalır.
            </h2>
            <p className="measure mt-6 text-[#c4d0e0]">
              Neyin otomatik ilerlediği, neyin bir insanı beklediği ve bir şey ters gittiğinde ne olacağı
              baştan yazılır.
            </p>
          </div>
        </div>
        <dl className="control-points">
          {controlPoints.map((point) => (
            <div key={point.title} className="control-points__item">
              <dt className="t-h3 flex items-center gap-3">
                <span aria-hidden="true" className="ring stage-agent" />
                {point.title}
              </dt>
              <dd className="measure mt-2 text-mute">{point.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
