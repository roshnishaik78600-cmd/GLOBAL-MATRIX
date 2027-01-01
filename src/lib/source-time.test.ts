import { describe, expect, it } from "vitest";
import { evidenceStatus, ecbPublicationCheck, sourceDateMs } from "./source-time";
import { POLL, sourceBackoff } from "./sources-poll";
import { STALE_AFTER_MS } from "./sources";
describe("source time integrity", () => {
  it("rejects impossible dates instead of normalizing them", () => {
    expect(sourceDateMs("20270230T120000Z")).toBeUndefined();
    expect(sourceDateMs("2027-13-01")).toBeUndefined();
    expect(sourceDateMs("20270101T010203Z")).toBe(Date.UTC(2027, 0, 1, 1, 2, 3));
  });
  it("separates current retrieval status from annual observation periods", () => {
    const now = Date.UTC(2027, 0, 1);
    expect(evidenceStatus("worldbank", now - 1000, false, now)).toBe("Current");
    expect(evidenceStatus("worldbank", now - STALE_AFTER_MS.worldbank!, false, now)).toBe("Stale");
    expect(evidenceStatus("gdelt", 0, false, now)).toBe("Unavailable");
    expect(evidenceStatus("gdelt", now, true, now)).toBe("Refreshing");
    expect(sourceDateMs("2025")).toBe(Date.UTC(2025, 0, 1));
  });
  it("backs off exponentially and caps delay", () => {
    const policy = POLL.gdelt!;
    expect(sourceBackoff(policy, 1)).toBe(10 * 60_000);
    expect(sourceBackoff(policy, 2)).toBe(20 * 60_000);
    expect(sourceBackoff(policy, 100)).toBe(3 * 3_600_000);
  });
  it("skips TARGET holiday and weekends after a completed prior publication check", () => {
    expect(ecbPublicationCheck(Date.UTC(2027, 0, 1, 18), Date.UTC(2026, 11, 31, 17))).toEqual({
      due: false,
      nextAt: Date.UTC(2027, 0, 4, 15, 15),
    });
  });
  it("uses summer time and skips Easter closing days", () => {
    expect(ecbPublicationCheck(Date.UTC(2027, 6, 1, 15), 0).nextAt).toBe(
      Date.UTC(2027, 6, 2, 14, 15),
    );
    expect(ecbPublicationCheck(Date.UTC(2027, 2, 26, 18), Date.UTC(2027, 2, 25, 17))).toEqual({
      due: false,
      nextAt: Date.UTC(2027, 2, 30, 14, 15),
    });
  });
});
