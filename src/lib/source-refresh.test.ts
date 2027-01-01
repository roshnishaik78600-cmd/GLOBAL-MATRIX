import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({
  cached: "previous valid dataset",
  writes: 0,
  runs: [] as { ok: boolean }[],
  claimed: false,
  failWrite: false,
  cooldown: false,
  failLock: false,
}));
import { coordinateSourceRefresh } from "./backend/server";
import { sourcesDue } from "./source-freshness";
const valid = {
  data: [
    {
      reporterCode: 699,
      flowCode: "X",
      primaryValue: 100,
      period: String(new Date().getUTCFullYear() - 1),
      partnerCode: 0,
      cmdCode: "TOTAL",
    },
    {
      reporterCode: 699,
      flowCode: "M",
      primaryValue: 80,
      period: String(new Date().getUTCFullYear() - 1),
      partnerCode: 0,
      cmdCode: "TOTAL",
    },
  ],
};
function transport(provider: () => Promise<Response>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/rpc/claim_source_refresh")) {
      const claim = state.cooldown
        ? { proceed: false, reason: "cooling_down", retryInMs: 1000 }
        : state.claimed
          ? { proceed: false, reason: "in_flight", retryInMs: 100 }
          : { proceed: true };
      state.claimed = true;
      return Response.json(claim);
    }
    if (url.includes("/rpc/replace_verified_observation")) {
      if (state.failWrite) return Response.json({ message: "write failed" }, { status: 500 });
      const body = JSON.parse(String(init?.body));
      state.cached = body.p_item.payload;
      state.writes++;
      return Response.json(true);
    }
    if (url.includes("/rest/v1/source_runs")) {
      if (init?.method === "POST") {
        state.runs.push(JSON.parse(String(init.body)));
        return new Response(null, { status: 201 });
      }
      return Response.json(null);
    }
    if (url.includes("/rest/v1/source_locks"))
      return init?.method === "PATCH"
        ? state.failLock
          ? Response.json({ message: "write failed" }, { status: 500 })
          : new Response(null, { status: 204 })
        : Response.json({ id: "lock", consecutive_failures: 0, failures: 0 });
    return provider();
  });
}
beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://test.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only-value");
  state.cached = "previous valid dataset";
  state.writes = 0;
  state.runs = [];
  state.claimed = false;
  state.failWrite = false;
  state.cooldown = false;
  state.failLock = false;
  vi.stubGlobal(
    "fetch",
    transport(async () => new Response(JSON.stringify(valid), { status: 200 })),
  );
});
describe("shared source refresh coordinator", () => {
  it("refreshes stale data selected by the access freshness decision", async () => {
    const now = Date.now();
    const due = sourcesDue(
      [
        {
          sourceId: "comtrade",
          lastVerifiedAt: now - 13 * 3_600_000,
          lastAttemptAt: now - 13 * 3_600_000,
        },
      ],
      now,
    );
    expect(due).toEqual(["comtrade"]);
    if (due.includes("comtrade")) await coordinateSourceRefresh("comtrade");
    expect(state.writes).toBe(1);
  });
  it("retries one transient provider error and then stores the successful response", async () => {
    let attempts = 0;
    vi.stubGlobal(
      "fetch",
      transport(async () =>
        ++attempts === 1 ? new Response("Unavailable", { status: 503 }) : Response.json(valid),
      ),
    );
    expect(await coordinateSourceRefresh("comtrade")).toMatchObject({ refreshed: 1, failed: 0 });
    expect(attempts).toBe(2);
  });
  it("stores a successful validated provider response", async () => {
    expect(await coordinateSourceRefresh("comtrade")).toMatchObject({ refreshed: 1, failed: 0 });
    expect(state.writes).toBe(1);
    expect(JSON.parse(state.cached)[0].exportsUsd).toBe(100);
  });
  it("rejects simultaneous duplicate requests before calling the provider twice", async () => {
    const results = await Promise.all([
      coordinateSourceRefresh("comtrade"),
      coordinateSourceRefresh("comtrade"),
    ]);
    expect(results.filter((r) => r.skipped === "in_flight")).toHaveLength(1);
    expect(state.writes).toBe(1);
  });
  it("preserves the prior dataset on provider failure", async () => {
    vi.stubGlobal(
      "fetch",
      transport(async () => new Response("Unavailable", { status: 503 })),
    );
    expect((await coordinateSourceRefresh("comtrade")).failed).toBe(1);
    expect(state.cached).toBe("previous valid dataset");
    expect(state.runs[0]?.ok).toBe(false);
  });
  it("preserves the prior dataset on invalid responses", async () => {
    vi.stubGlobal(
      "fetch",
      transport(
        async () =>
          new Response(
            JSON.stringify({
              data: [
                {
                  reporterCode: 699,
                  flowCode: "X",
                  primaryValue: 100,
                  period: String(new Date().getUTCFullYear() - 1),
                  partnerCode: 0,
                  cmdCode: "TOTAL",
                },
              ],
            }),
          ),
      ),
    );
    expect((await coordinateSourceRefresh("comtrade")).failed).toBe(1);
    expect(state.writes).toBe(0);
    expect(state.cached).toBe("previous valid dataset");
  });
  it("does not report success when storage fails", async () => {
    state.failWrite = true;
    expect(await coordinateSourceRefresh("comtrade")).toMatchObject({ refreshed: 0, failed: 1 });
    expect(state.cached).toBe("previous valid dataset");
    expect(state.runs[0]?.ok).toBe(false);
  });
});

it("honors cooldown before making any upstream request, including manual requests", async () => {
  state.cooldown = true;
  const provider = vi.fn(async () => Response.json(valid));
  vi.stubGlobal("fetch", transport(provider));
  expect((await coordinateSourceRefresh("comtrade", true)).skipped).toBe("cooling_down");
  expect(provider).not.toHaveBeenCalled();
  expect(state.writes).toBe(0);
});
it("does not silently ignore governor completion write failures", async () => {
  state.failLock = true;
  await expect(coordinateSourceRefresh("comtrade")).rejects.toThrow(
    "completion could not be saved",
  );
});
it("rejects totals for a different partner instead of mislabelling them World", async () => {
  vi.stubGlobal(
    "fetch",
    transport(async () =>
      Response.json({ data: valid.data.map((r) => ({ ...r, partnerCode: 156 })) }),
    ),
  );
  expect((await coordinateSourceRefresh("comtrade")).failed).toBe(1);
  expect(state.cached).toBe("previous valid dataset");
});
it("uses the prior available reporting year when the newest year is empty", async () => {
  vi.stubGlobal(
    "fetch",
    transport(async () => {
      const prior = String(new Date().getUTCFullYear() - 2);
      return Response.json({ data: valid.data.map((r) => ({ ...r, period: prior })) });
    }),
  );
  expect((await coordinateSourceRefresh("comtrade")).refreshed).toBe(1);
  expect(JSON.parse(state.cached)[0].period).toBe(String(new Date().getUTCFullYear() - 2));
});
