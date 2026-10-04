import { BrandMark } from "./brand-logo";

/**
 * One connector geometry used across the site: input ring (cyan) →
 * processing (blue) → outcome ring (violet). When an agent takes part, the
 * middle node is the Orkeflow mark; otherwise it is a filled blue ring.
 * Decorative: the surrounding text always states the same information.
 */
export function FlowConnector({
  agent = false,
  className = "",
  lit = true,
}: {
  agent?: boolean;
  className?: string;
  /** When false the line stays in rule colour until hovered (see .connector-dim). */
  lit?: boolean;
}) {
  return (
    <span aria-hidden="true" className={`connector ${lit ? "" : "connector-dim"} ${className}`}>
      <span className="ring stage-in" />
      <span className="connector__seg connector__seg--in" />
      {agent ? (
        <BrandMark size={32} className="connector__agent" />
      ) : (
        <span className="ring ring-filled stage-process" />
      )}
      <span className="connector__seg connector__seg--out" />
      <span className="ring stage-agent" />
    </span>
  );
}
