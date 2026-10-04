"use client";

import { useEffect } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics";

/** Records a page-level view event once (service_view, scenario_view). */
export function TrackView({
  event,
  service,
  scenario,
}: {
  event: Extract<AnalyticsEvent, "service_view" | "scenario_view">;
  service?: string;
  scenario?: string;
}) {
  useEffect(() => {
    track(event, { service, scenario });
  }, [event, service, scenario]);
  return null;
}
