"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { track } from "@/lib/analytics";

/** Link to the project form that records `cta_project_click` (no personal data). */
export function CtaLink({
  source,
  service,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { source: string; service?: string }) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        track("cta_project_click", { source, service });
        onClick?.(event);
      }}
    />
  );
}
