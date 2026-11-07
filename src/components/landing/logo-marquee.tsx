const TECH = ["OpenAI", "n8n", "Make", "Supabase", "Zapier", "Python"];

// Endless strip: the list is printed twice and slides by half its width.
// The copy is hidden from assistive tech so names are announced once.
export function LogoMarquee() {
  return (
    <div className="marquee relative overflow-hidden">
      <div className="marquee-track flex w-max items-center">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1 ? true : undefined}
            className="flex shrink-0 items-center gap-12 pr-12 md:gap-20 md:pr-20 opacity-60"
          >
            {TECH.map((name) => (
              <li key={name} className="whitespace-nowrap font-semibold text-lg tracking-tight">
                {name}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
