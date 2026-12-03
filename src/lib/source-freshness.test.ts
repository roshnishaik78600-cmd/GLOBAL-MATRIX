import { describe, expect, it } from "vitest";
import { sourcesDue } from "./source-freshness";

const HOUR = 3_600_000;
const now = Date.UTC(2026, 11, 3, 12);

describe("sourcesDue", () => {
  it("refreshes a source whose verified reading is older than its interval (ECB 3h)", () => {
    expect(
      sourcesDue(
        [{ sourceId: "ecb", lastVerifiedAt: now - 4 * HOUR, lastAttemptAt: now - 4 * HOUR }],
        now,
      ),
    ).toEqual(["ecb"]);
  });
  it("skips a source still inside its interval", () => {
    expect(
      sourcesDue(
        [{ sourceId: "ecb", lastVerifiedAt: now - 1 * HOUR, lastAttemptAt: now - 1 * HOUR }],
        now,
      ),
    ).toEqual([]);
  });
  it("skips a stale source that was attempted recently, so failures are not retried per visit", () => {
    expect(
      sourcesDue([{ sourceId: "gdelt", lastVerifiedAt: 0, lastAttemptAt: now - 5 * 60_000 }], now),
    ).toEqual([]);
  });
  it("refreshes a source that was never contacted", () => {
    expect(
      sourcesDue([{ sourceId: "worldbank", lastVerifiedAt: 0, lastAttemptAt: 0 }], now),
    ).toEqual(["worldbank"]);
  });
  it("ignores unknown sources", () => {
    expect(sourcesDue([{ sourceId: "made-up", lastVerifiedAt: 0, lastAttemptAt: 0 }], now)).toEqual(
      [],
    );
  });
  it("refreshes exactly at the check boundary", () => {
    expect(
      sourcesDue(
        [{ sourceId: "ecb", lastVerifiedAt: now - 3 * HOUR, lastAttemptAt: now - 3 * HOUR }],
        now,
      ),
    ).toEqual(["ecb"]);
  });
  it("deduplicates repeated source entries", () => {
    expect(
      sourcesDue(
        [
          { sourceId: "worldbank", lastVerifiedAt: 0, lastAttemptAt: 0 },
          { sourceId: "worldbank", lastVerifiedAt: 0, lastAttemptAt: 0 },
        ],
        now,
      ),
    ).toEqual(["worldbank"]);
  });
});
