import Link from "next/link";

type Variant = "dark" | "light" | "white" | "black";

// Logo SVGs are binding brand assets (prd.md §4.3): served untouched from
// /brand, sized by height with width following the 856:256 ratio.
const RATIO = 856 / 256;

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
  const img = (
    // A plain <img> keeps the vector file untouched (no raster optimisation).
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/brand/orkeflow-logo-${variant}.svg`}
      alt={href ? "" : "Orkeflow"}
      width={Math.round(height * RATIO)}
      height={height}
      style={{ height, width: "auto" }}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );

  if (!href) return img;

  return (
    <Link href={href} aria-label={label} className="inline-flex shrink-0 items-center rounded-[2px]">
      {img}
    </Link>
  );
}

export function BrandMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/orkeflow-mark.svg"
      alt=""
      width={size}
      height={size}
      className={className}
      decoding="async"
    />
  );
}
