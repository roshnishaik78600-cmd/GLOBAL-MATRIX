import { ClientOnly } from "@tanstack/react-router";
import { localSourceTime } from "@/lib/source-time";

/** Stable SSR fallback; the visitor's timezone is applied only after hydration. */
export function EvidenceTime({ at }: { at: number }) {
  const utc =
    Number.isFinite(at) && at > 0
      ? new Date(at).toISOString().replace("T", " ").replace("Z", " UTC")
      : "Unavailable";
  return (
    <time dateTime={at > 0 ? new Date(at).toISOString() : undefined} title={utc}>
      <ClientOnly fallback={utc}>{localSourceTime(at)}</ClientOnly>
    </time>
  );
}
