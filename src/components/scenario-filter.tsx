"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { scenarios, teamLabels } from "@/content/scenarios";
import { services } from "@/content/services";
import type { ScenarioTeam, ServiceSlug } from "@/content/types";
import { ScenarioRoutes } from "./scenario-routes";

const teams = Object.entries(teamLabels) as [ScenarioTeam, string][];

/**
 * Two filter groups (team, service). State lives in the URL (?ekip=&hizmet=)
 * and each change pushes a history entry, so Back restores the previous
 * selection. Unknown parameter values are ignored.
 */
export function ScenarioFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const teamParam = params.get("ekip");
  const serviceParam = params.get("hizmet");
  const team = teams.some(([key]) => key === teamParam) ? (teamParam as ScenarioTeam) : null;
  const service = services.some((s) => s.slug === serviceParam) ? (serviceParam as ServiceSlug) : null;

  const results = scenarios.filter(
    (s) => (!team || s.team === team) && (!service || s.services.includes(service)),
  );

  function update(key: "ekip" | "hizmet", value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const hasFilters = Boolean(team || service);

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-8">
        <div role="group" aria-labelledby="filtre-ekip" className="lg:col-span-5">
          <p id="filtre-ekip" className="t-label">
            Ekip
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!team} onClick={() => update("ekip", null)}>
              Tümü
            </button>
            {teams.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={team === key}
                onClick={() => update("ekip", team === key ? null : key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-labelledby="filtre-hizmet" className="lg:col-span-7">
          <p id="filtre-hizmet" className="t-label">
            İlgili hizmet
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!service} onClick={() => update("hizmet", null)}>
              Tümü
            </button>
            {services.map((s) => (
              <button
                key={s.slug}
                type="button"
                className="chip"
                aria-pressed={service === s.slug}
                onClick={() => update("hizmet", service === s.slug ? null : s.slug)}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
        <p role="status" aria-live="polite" className="text-[0.98rem] text-mute">
          {results.length > 0
            ? `${results.length} örnek senaryo gösteriliyor${hasFilters ? " (filtre uygulandı)" : ""}.`
            : "Bu seçimle eşleşen örnek senaryo yok."}
        </p>
        {hasFilters ? (
          <button type="button" className="link-quiet min-h-11 text-[0.98rem]" onClick={() => router.push(pathname, { scroll: false })}>
            Filtreleri temizle
          </button>
        ) : null}
      </div>

      <div className="mt-8">
        {results.length > 0 ? (
          <ScenarioRoutes items={results} headingLevel={2} />
        ) : (
          <div className="border-y border-rule py-14">
            <p className="t-h3 max-w-[28ch]">Bu ekip ve hizmet birleşimi için henüz bir örnek senaryomuz yok.</p>
            <p className="measure mt-4 text-mute">
              Bu, böyle bir akışın kurulamayacağı anlamına gelmez; yalnızca burada örneklenmemiş demektir. Filtreleri
              değiştirebilir ya da kendi sürecinizi anlatabilirsiniz.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn btn-ghost" onClick={() => router.push(pathname, { scroll: false })}>
                Filtreleri temizle
              </button>
              <Link href={service ? `/iletisim?hizmet=${service}` : "/iletisim"} className="btn btn-primary">
                Sürecinizi anlatın
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
