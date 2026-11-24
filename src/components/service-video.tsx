import { JsonLd } from "@/components/json-ld";
import type { ServiceVideo as Video } from "@/content/service-videos";
import { absoluteUrl } from "@/lib/site-config";

/** Short narrated promo for one service, with captions and the spoken text. */
export function ServiceVideo({ video, name, summary }: { video: Video; name: string; summary: string }) {
  const base = `/media/hizmetler/${video.slug}`;
  return (
    <section aria-labelledby="video-baslik" className="section border-b border-rule">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: `${name} | Orkeflow`,
          description: summary,
          thumbnailUrl: absoluteUrl(`${base}.jpg`),
          contentUrl: absoluteUrl(`${base}.mp4`),
          uploadDate: video.uploadDate,
          duration: `PT${video.durationSeconds}S`,
          inLanguage: "tr",
          transcript: video.transcript.join(" "),
        }}
      />
      <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <h2 id="video-baslik" className="t-h2">
            {video.durationSeconds} saniyede {name.toLocaleLowerCase("tr")}
          </h2>
          <p className="measure mt-6 text-mute">Sesli anlatım. Altyazıyı oynatıcının menüsünden açabilirsiniz.</p>
          <details className="mt-6 border-t border-rule pt-4">
            <summary className="cursor-pointer font-medium text-ink">Videonun metni</summary>
            <div className="mt-4 space-y-3 text-soft">
              {video.transcript.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </details>
        </div>
        <div className="lg:col-span-8">
          <video
            controls
            playsInline
            preload="metadata"
            poster={`${base}.jpg`}
            width={1920}
            height={1080}
            className="aspect-video h-auto w-full rounded-[8px] border border-rule bg-surface"
          >
            <source src={`${base}.mp4`} type="video/mp4" />
            <track kind="captions" srcLang="tr" label="Türkçe" src={`${base}.vtt`} />
          </video>
        </div>
      </div>
    </section>
  );
}
