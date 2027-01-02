import { describe, expect, it } from "vitest";
import { NIGHTS } from "../src/night.ts";
import { poseAt } from "../src/path.ts";
import { planNight } from "../src/plan.ts";
import { planTrips, TOLL_AT, vehiclesAt } from "../src/road.ts";
import { storyOf } from "../src/story.ts";
import { real } from "./real.ts";

describe.each(NIGHTS.map((n) => n.date))("the story of %s", (date) => {
  const night = real(date);
  const plan = planNight(night);
  const story = storyOf(night, plan);

  it("has every scene and ends with no guard on", () => {
    expect(story.length).toBe(10);
    expect(story.at(-1)?.guards).toEqual([]);
  });
  it("tells that night's own numbers", () => {
    const words = story.map((s) => s.words).join(" ");
    for (const n of [night.totals.tries, night.totals.entered, night.left.lock.length, night.left.dig.length]) {
      expect(words).toContain(n.toLocaleString("en-US"));
    }
    expect(words).not.toMatch(/undefined|NaN/);
  });
  it("takes the road when it's full, and closes the toll", () => {
    const [open, shut] = story.filter((s) => s.toll);
    expect([open?.toll, shut?.toll]).toEqual(["open", "shut"]);
    expect(open?.words).toContain(night.ghosts.reduce((sum, g) => sum + (g.through?.asked ?? 0), 0).toLocaleString("en-US"));
    const there = vehiclesAt(planTrips(night), open?.t ?? 0, "open");
    expect(there.length).toBeGreaterThan(5);
    expect(vehiclesAt(planTrips(night), shut?.t ?? 0, "shut").every((v) => v.along <= TOLL_AT)).toBe(true);
  });
  it("looks at a ghost that's really doing it", () => {
    for (const [i, act] of [[2, "lock"], [3, "dig"]] as const) {
      const scene = story[i];
      const busy = plan.filter((p) => scene && p.from <= scene.t && scene.t < p.to).map((p) => poseAt(p, scene?.t ?? 0));
      expect(busy.some((pose) => pose.act === act && pose.x === scene?.look?.x)).toBe(true);
    }
  });
});

it("leaves out what a quiet night doesn't have", () => {
  const night = real("2019-10-31");
  const story = storyOf({ ...night, crews: [] }, []);
  expect(story.length).toBe(7);
  const nobody = { ...night, crews: [], ghosts: night.ghosts.filter((g) => !g.through) };
  expect(storyOf(nobody, []).some((s) => s.toll)).toBe(false);
});
