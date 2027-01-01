import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({
  readings: [] as Record<string, unknown>[],
  runs: [] as Record<string, unknown>[],
  error: false,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        then: (resolve: (r: unknown) => unknown) =>
          Promise.resolve({
            data: state.readings,
            error: state.error ? new Error("read failed") : null,
          }).then(resolve),
      };
      return query;
    },
    rpc: async () => ({ data: { runs: state.runs }, error: null }),
  },
}));
import { api } from "./backend/api";
beforeEach(() => {
  state.error = false;
  state.readings = [
    {
      source_id: "gdelt",
      key: "headlines:trade war",
      ok: true,
      status: "observed",
      as_of: "20261231T010000Z",
      retrieved_at: "2027-01-01T01:00:00Z",
      published_at: "2026-12-31T01:00:00Z",
      payload: "[]",
    },
    {
      source_id: "gdelt",
      key: "headlines:sanctions",
      ok: true,
      status: "observed",
      as_of: "20270101T010000Z",
      retrieved_at: "2027-01-01T03:00:00Z",
      published_at: "2027-01-01T01:00:00Z",
      payload: "[]",
    },
  ];
  state.runs = [
    {
      source_id: "gdelt",
      key: "headlines:trade war",
      ok: false,
      retrieved_at: "2027-01-01T02:00:00Z",
      problem: "Prior reading retained",
    },
  ];
});
describe("source health integrity", () => {
  it("keeps a per-dataset failure visible despite another dataset succeeding later", async () => {
    const status = await api.observations.sourceStatus._run({ sourceId: "gdelt" });
    expect(status?.ok).toBe(false);
    expect(status?.problem).toBe("Prior reading retained");
    const health = await api.observations.sourceHealth._run({});
    expect(health.find((r) => r.sourceId === "gdelt")?.ok).toBe(false);
  });
  it("never labels legacy GDELT index timestamps as publisher publication times", async () => {
    const status = await api.observations.sourceStatus._run({ sourceId: "gdelt" });
    expect(status?.publishedAt).toBeUndefined();
  });
  it("clears failure only when the matching dataset has a later successful read", async () => {
    state.readings[0]!.retrieved_at = "2027-01-01T04:00:00Z";
    const status = await api.observations.sourceStatus._run({ sourceId: "gdelt" });
    expect(status?.ok).toBe(true);
    expect(status?.problem).toBeUndefined();
  });
  it("reports stored-reading query failures instead of returning an empty successful result", async () => {
    state.error = true;
    await expect(api.observations.observations._run({ sourceId: "gdelt" })).rejects.toThrow(
      "Stored readings could not be loaded",
    );
  });
});

it("shows all stored reference dates rather than choosing the newest retrieval's period", async () => {
  state.readings = state.readings.map((r, index) => ({
    ...r,
    source_id: "ecb",
    as_of: index === 0 ? "2026-12-31" : "2026-12-29",
  }));
  const health = await api.observations.sourceHealth._run({});
  expect(health.find((r) => r.sourceId === "ecb")?.referencePeriods).toEqual([
    "2026-12-29",
    "2026-12-31",
  ]);
});
