import Link from "next/link";

// "dark"/"white": light wordmark for dark surfaces; "light"/"black": graphite wordmark for light surfaces.
type Variant = "dark" | "light" | "white" | "black";

// The only brand mark is the orange/graphite triadic emblem (public/brand/orkeflow-emblem.png;
// sized copies come from `npm run sync:brand`). The lockup mirrors the landing navbar:
// emblem + "Orkeflow" set in Barlow, sized by height.
const EMBLEM_SMALL = "/brand/orkeflow-emblem-128.png";
const INK = { dark: "#FFFFFF", white: "#FFFFFF", light: "#111111", black: "#111111" } as const;

export function BrandLogo({
  variant = "dark",
  height = 34,
  href = "/",
  label = "Orkeflow ana sayfa",
  priority = false,
}: {
  variant?: Variant;
  height?: number;
  href?: string | null;
  label?: string;
  priority?: boolean;
}) {
  const lockup = (
    <span className="inline-flex shrink-0 items-center" style={{ gap: Math.round(height * 0.3) }}>
      {/* A plain <img> keeps the emblem file untouched (no raster re-encoding). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={EMBLEM_SMALL}
        alt=""
        width={height}
        height={height}
        style={{ height, width: height }}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
      />
      <span
        style={{
          color: INK[variant],
          fontSize: Math.round(height * 0.66),
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: "-0.01em",
        }}
      >
        Orkeflow
      </span>
    </span>
  );

  if (!href) return lockup;

  return (
    <Link href={href} aria-label={label} className="inline-flex shrink-0 items-center rounded-[2px]">
      {lockup}
    </Link>
  );
}

export function BrandMark({
  size = 40,
  className,
  alt = "Orkeflow amblemi",
}: {
  size?: number;
  className?: string;
  alt?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/orkeflow-emblem-128.png"
      alt={alt}
      width={size}
      height={size}
      className={className}
      decoding="async"
    />
  );
}
