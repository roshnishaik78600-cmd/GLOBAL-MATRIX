import { describe, expect, it } from "vitest";
import { SCENARIOS } from "./scenarios";
import { allAssessments } from "./engine";
import { NODES } from "./nodes";
import { groupByEvent, matchDependencies } from "./profile";

describe("assessment event grouping", () => {
  const assessments = allAssessments(SCENARIOS);
  const deps = NODES.map((n) => ({ kind: "node" as const, refId: n.id }));
  const matches = matchDependencies(deps, assessments);

  it("lists each event id once and the count equals eventCount", () => {
    for (const m of matches) {
      const groups = groupByEvent(m.contributions);
      const ids = groups.map((g) => g.eventId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(groups.length).toBe(m.eventCount);
    }
  });

  it("grouped contributions sum back to the displayed load", () => {
    for (const m of matches) {
      const raw = groupByEvent(m.contributions).reduce((s, g) => s + g.contribution, 0);
      expect(Math.min(1, raw / m.ceiling)).toBeCloseTo(m.load, 10);
    }
  });
});
