import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { coordinateSourceRefresh } from "@/lib/backend/server";
import { z } from "zod";

/**
 * Scheduled source refresh. Each source keeps its own cooldown and claim lock
 * (claimRefresh), so a frequent schedule only actually calls publishers when
 * their per-source interval has elapsed, and concurrent runs cannot overlap.
 */
export const Route = createFileRoute("/api/public/jobs/refresh-sources")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const ids = ["ecb", "gdelt", "worldbank", "comtrade"] as const;
        // One source per call keeps each request short; a body without a
        // source refreshes all four in turn.
        const parsed = z
          .object({ source: z.enum(ids).optional() })
          .strict()
          .safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return Response.json({ ok: false, error: "Invalid source request" }, { status: 400 });
        const picked = ids.filter((id) => !parsed.data.source || id === parsed.data.source);
        const results: Record<string, unknown> = {};
        for (const id of picked) {
          try {
            results[id] = await coordinateSourceRefresh(id);
          } catch (e) {
            console.error(`[refresh-sources] ${id} failed`, e);
            results[id] = { error: "refresh failed" };
          }
        }
        const ok = Object.values(results).every((result) => {
          const row = result as { error?: string; failed?: number };
          return !row.error && !row.failed;
        });
        return Response.json({ ok, results }, { status: ok ? 200 : 502 });
      },
    },
  },
});
