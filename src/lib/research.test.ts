import { describe, expect, it } from "vitest";
import { RESEARCH, getResearch } from "./research";
describe("research articles", () => {
  it("has unique slugs and descriptions within search snippet length", () => {
    expect(new Set(RESEARCH.map((r) => r.slug)).size).toBe(RESEARCH.length);
    for (const r of RESEARCH) expect(r.description.length).toBeLessThanOrEqual(160);
  });
  it("returns undefined for unknown slugs", () => {
    expect(getResearch("nope")).toBeUndefined();
  });
});
