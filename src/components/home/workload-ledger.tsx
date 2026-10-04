import { workloadRows } from "@/content/home";
import { FlowConnector } from "../flow-connector";

export function WorkloadLedger() {
  return (
    <section aria-labelledby="is-yuku-baslik" className="section">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          <h2 id="is-yuku-baslik" className="t-h2 lg:col-span-6">
            Ekiplerin her hafta elle yaptığı dört iş
          </h2>
          <p className="measure text-mute lg:col-span-5 lg:col-start-8">
            Solda bugün nasıl yapıldığı, sağda bir akışa bağlandığında nasıl işlediği.
          </p>
        </div>

        <div className="mt-12 lg:mt-16">
          <div
            aria-hidden="true"
            className="hidden grid-cols-12 gap-8 border-b border-rule pb-3 lg:grid"
          >
            <span className="t-label col-span-3">İş</span>
            <span className="t-label col-span-3">Bugün elle</span>
            <span className="t-label col-span-2">Akış</span>
            <span className="t-label col-span-4">Akışa bağlandığında</span>
          </div>

          <ul>
            {workloadRows.map((row) => (
              <li
                key={row.id}
                id={row.id}
                className="grid scroll-mt-[calc(var(--header-h)+24px)] gap-4 border-b border-rule py-8 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-9"
              >
                <h3 className="t-h3 lg:col-span-3">{row.name}</h3>
                <p className="text-mute lg:col-span-3">
                  <span className="t-label mb-1 block lg:sr-only">Bugün elle</span>
                  {row.today}
                </p>
                <FlowConnector agent={row.agent} className="my-1 lg:col-span-2 lg:my-0" />
                <p className="text-ink lg:col-span-4">
                  <span className="t-label mb-1 block lg:sr-only">Akışa bağlandığında</span>
                  {row.flow}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
