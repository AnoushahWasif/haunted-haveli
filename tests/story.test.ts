import { describe, expect, it } from "vitest";
import { NIGHTS } from "../src/night.ts";
import { poseAt } from "../src/path.ts";
import { planNight } from "../src/plan.ts";
import { storyOf } from "../src/story.ts";
import { real } from "./real.ts";

describe.each(NIGHTS.map((n) => n.date))("the story of %s", (date) => {
  const night = real(date);
  const plan = planNight(night);
  const story = storyOf(night, plan);

  it("has every scene and ends with no guard on", () => {
    expect(story.length).toBe(8);
    expect(story.at(-1)?.guards).toEqual([]);
  });
  it("tells that night's own numbers", () => {
    const words = story.map((s) => s.words).join(" ");
    for (const n of [night.totals.tries, night.totals.entered, night.left.lock.length, night.left.dig.length]) {
      expect(words).toContain(n.toLocaleString("en-US"));
    }
    expect(words).not.toMatch(/undefined|NaN/);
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
  expect(story.length).toBe(5);
});
