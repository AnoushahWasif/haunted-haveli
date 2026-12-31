import { describe, expect, it } from "vitest";
import { NIGHTS } from "../src/night.ts";
import { askedBy, EACH_TRIP, HEADINGS, planTrips, TOLL_AT, vehiclesAt } from "../src/road.ts";
import { real } from "./real.ts";

const night = real("2019-10-31");
const trips = planTrips(night);

describe("the road", () => {
  it.each(NIGHTS.map((n) => n.date))("%s: the slots add up to what the ghosts asked for", (date) => {
    const n = real(date);
    const total = askedBy(n, 86400);
    for (const to of HEADINGS) {
      expect(total[to]).toBe(n.ghosts.reduce((sum, g) => sum + (g.through?.to[to] ?? 0), 0));
    }
    expect(total.web + total.mail + total.other).toBe(n.ghosts.reduce((sum, g) => sum + (g.through?.asked ?? 0), 0));
  });

  it("sends one vehicle for every fifty requests", () => {
    for (const to of HEADINGS) {
      const asked = askedBy(night, 86400)[to];
      expect(trips.filter((t) => t.to === to)).toHaveLength(Math.floor(asked / EACH_TRIP + 0.5));
    }
  });

  it("is the same whichever way the clock was dragged", () => {
    const first = vehiclesAt(trips, 50000, "open");
    vehiclesAt(trips, 80000, "shut");
    expect(vehiclesAt(trips, 50000, "open")).toEqual(first);
    expect(first.length).toBeGreaterThan(0);
  });

  it("lets nothing past a shut toll, at any hour", () => {
    for (let t = 0; t <= 86400; t += 600) {
      for (const v of vehiclesAt(trips, t, "shut")) expect(v.along).toBeLessThanOrEqual(TOLL_AT);
    }
  });

  it("can stop only the email", () => {
    let passed = 0;
    for (let t = 0; t <= 86400; t += 600) {
      const beyond = vehiclesAt(trips, t, "mail").filter((v) => v.along > TOLL_AT);
      expect(beyond.every((v) => v.to !== "mail")).toBe(true);
      passed += beyond.length;
    }
    expect(passed).toBeGreaterThan(0);
  });

  it("never has a crowd a phone couldn't draw", () => {
    for (let t = 0; t <= 86400; t += 300) expect(vehiclesAt(trips, t, "open").length).toBeLessThan(80);
  });
});
