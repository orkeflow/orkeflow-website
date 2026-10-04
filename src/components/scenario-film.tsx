import type { ScenarioSlug } from "@/content/types";

// Version the film and poster together so cached renders cannot mask new ones.
const FILM_VERSION = "20261004";

/**
 * A scenario's 12-second film in a 16:9 frame. Unlike the hero film it never
 * autoplays: the poster holds the frame and the visitor starts it with the
 * native controls. Files live in public/media/scenarios, named by slug.
 */
export function ScenarioFilm({
  slug,
  title,
  description,
}: {
  slug: ScenarioSlug;
  title: string;
  description: string;
}) {
  const base = `/media/scenarios/${slug}`;
  const src = `${base}-1080p.mp4?v=${FILM_VERSION}`;
  const descriptionId = `${slug}-film-aciklama`;

  return (
    <figure className="m-0">
      <div className="relative aspect-video w-full overflow-hidden rounded-[8px] border border-rule bg-night">
        <video
          controls
          muted
          playsInline
          preload="none"
          poster={`${base}-poster.jpg?v=${FILM_VERSION}`}
          width={1920}
          height={1080}
          aria-label={`${title} senaryo filmi`}
          aria-describedby={descriptionId}
          className="absolute inset-0 h-full w-full object-contain"
        >
          <source src={src} type="video/mp4" />
          <track kind="descriptions" src={`${base}.vtt`} srcLang="tr" label="Türkçe sahne açıklaması" />
          <a href={src}>Videoyu açın</a>
        </video>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-rule pb-3">
        <span className="t-label">Senaryo filmi, 12 saniye, sessiz. Veriler ve ekranlar temsilidir.</span>
        <p id={descriptionId} className="sr-only">
          {description}
        </p>
      </figcaption>
    </figure>
  );
}
