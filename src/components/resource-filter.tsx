"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { topicLabels } from "@/content/articles";
import type { Article, ArticleTopic } from "@/content/types";
import { ArticleList } from "./article-list";

const topics = Object.entries(topicLabels) as [ArticleTopic, string][];

function normalise(text: string) {
  return text.toLocaleLowerCase("tr").normalize("NFC");
}

/**
 * Topic chips and a text search over published articles. Both live in the
 * URL (?konu=&ara=); topic changes push history entries, search updates
 * replace the current entry so Back does not step through every keystroke.
 */
export function ResourceFilter({ items }: { items: Article[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const topicParam = params.get("konu");
  const topic = topics.some(([key]) => key === topicParam) ? (topicParam as ArticleTopic) : null;
  const urlQuery = params.get("ara") ?? "";
  const [query, setQuery] = useState(urlQuery);

  // Back/Forward can restore a different search term; mirror it into the input.
  useEffect(() => {
    const onPop = () => setQuery(new URLSearchParams(window.location.search).get("ara") ?? "");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function navigate(next: URLSearchParams, mode: "push" | "replace") {
    const qs = next.toString();
    const href = qs ? `${pathname}?${qs}` : pathname;
    if (mode === "push") router.push(href, { scroll: false });
    else router.replace(href, { scroll: false });
  }

  function setTopic(value: ArticleTopic | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set("konu", value);
    else next.delete("konu");
    navigate(next, "push");
  }

  function setSearch(value: string) {
    setQuery(value);
    const next = new URLSearchParams(params.toString());
    if (value.trim()) next.set("ara", value);
    else next.delete("ara");
    navigate(next, "replace");
  }

  const q = normalise(query.trim());
  const results = items.filter(
    (a) =>
      (!topic || a.topic === topic) &&
      (!q || normalise(`${a.title} ${a.summary}`).includes(q)),
  );
  const hasFilters = Boolean(topic || q);

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-8">
        <div role="group" aria-labelledby="konu-etiket" className="lg:col-span-7">
          <p id="konu-etiket" className="t-label">
            Konu
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!topic} onClick={() => setTopic(null)}>
              Tümü
            </button>
            {topics.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={topic === key}
                onClick={() => setTopic(topic === key ? null : key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2 lg:col-span-5">
          <label htmlFor="kaynak-ara" className="field-label">
            Yazılarda ara
          </label>
          <input
            id="kaynak-ara"
            type="search"
            className="field-input"
            value={query}
            autoComplete="off"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
        <p role="status" aria-live="polite" className="text-[0.98rem] text-mute">
          {results.length > 0 ? `${results.length} yazı gösteriliyor.` : "Bu seçimle eşleşen yazı yok."}
        </p>
        {hasFilters ? (
          <button
            type="button"
            className="link-quiet min-h-11 text-[0.98rem]"
            onClick={() => {
              setQuery("");
              router.push(pathname, { scroll: false });
            }}
          >
            Filtreleri temizle
          </button>
        ) : null}
      </div>

      <div className="mt-6">
        {results.length > 0 ? (
          <ArticleList items={results} />
        ) : (
          <div className="border-y border-rule py-14">
            <p className="t-h3 max-w-[30ch]">
              {q ? `“${query.trim()}” için sonuç bulunamadı.` : "Bu konuda henüz yayımlanmış yazı yok."}
            </p>
            <p className="measure mt-4 text-mute">
              Farklı bir kelime deneyin ya da filtreleri temizleyerek tüm yazıları görün.
            </p>
            <button
              type="button"
              className="btn btn-ghost mt-8"
              onClick={() => {
                setQuery("");
                router.push(pathname, { scroll: false });
              }}
            >
              Filtreleri temizle
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
