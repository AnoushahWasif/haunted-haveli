import { describe, expect, it } from "vitest";
import { KINDS } from "../src/night.ts";
import { poseAt, route } from "../src/path.ts";
import { countUpTo, GATE_PLACES, houseAt, PACE, planNight, YARD_PLACES } from "../src/plan.ts";
import { real } from "./night.test.ts";

const night = real("2019-10-31");
const plan = planNight(night);

describe("planNight", () => {
  it("never puts two ghosts in one place at one time", () => {
    for (let t = 0; t < 86400; t += 600) {
      const here = houseAt(night, plan, t).here;
      const atGate = here.filter((p) => ["knocker", "peeker"].includes(p.ghost.kind));
      expect(new Set(atGate.map((p) => p.place)).size).toBe(atGate.length);
      expect(atGate.length).toBeLessThanOrEqual(GATE_PLACES);
      const inside = here.filter((p) => !atGate.includes(p));
      expect(new Set(inside.map((p) => p.place)).size).toBe(inside.length);
      expect(inside.length).toBeLessThanOrEqual(YARD_PLACES);
    }
  });
  it("shows every kind of ghost at some point", () => {
    expect(new Set(plan.map((p) => p.ghost.kind))).toEqual(new Set(KINDS));
  });
  it("keeps the house busy", () => {
    let quiet = 0;
    for (let t = 1800; t < 86400; t += 600) if (houseAt(night, plan, t).here.length < 3) quiet++;
    expect(quiet).toBeLessThan(8);
  });
  it("gives the same plan every time", () => {
    expect(planNight(night).map((p) => [p.index, p.place])).toEqual(plan.map((p) => [p.index, p.place]));
  });
});

describe("houseAt", () => {
  it("starts empty and ends with everything counted", () => {
    const start = houseAt(night, plan, 0);
    const end = houseAt(night, plan, 86400);
    expect(start.tries).toBe(0);
    expect(end.tries).toBe(night.totals.tries);
    expect(end.boxes).toBe(night.left.box.length);
    expect(end.holes).toBe(night.left.dig.length);
    expect(end.visitors).toBe(night.ghosts.length);
  });
  it("only ever counts up as the night goes on", () => {
    let last = houseAt(night, plan, 0);
    for (let t = 97; t <= 86400; t += 97) {
      const now = houseAt(night, plan, t);
      for (const key of ["tries", "boxes", "locks", "holes", "visitors"] as const) {
        expect(now[key]).toBeGreaterThanOrEqual(last[key]);
      }
      last = now;
    }
  });
});

describe("countUpTo", () => {
  it.each([[[], 5, 0], [[1, 2, 2, 9], 0, 0], [[1, 2, 2, 9], 2, 3], [[1, 2, 2, 9], 99, 4]])(
    "%j up to %d is %d",
    (times, t, n) => expect(countUpTo(times, t)).toBe(n),
  );
});

describe("poseAt", () => {
  it("fades in and out, and never jumps", () => {
    for (const placed of plan.slice(0, 120)) {
      expect(poseAt(placed, placed.from).fade).toBe(0);
      expect(poseAt(placed, placed.to).fade).toBe(0);
      let last = poseAt(placed, placed.from);
      const frame = PACE / 60;
      for (let t = placed.from + frame; t < placed.to; t += frame) {
        const now = poseAt(placed, t);
        expect(Math.hypot(now.x - last.x, now.z - last.z)).toBeLessThan(0.4);
        last = now;
      }
    }
  });
  it("does every act of the visit, in the recorded order", () => {
    for (const placed of plan.slice(0, 120)) {
      const seen: string[] = [];
      for (let i = 0; i <= 600; i++) {
        const { act } = poseAt(placed, placed.from + ((placed.to - placed.from) * i) / 600);
        if (act && seen.at(-1) !== act) seen.push(act);
      }
      expect(seen).toEqual(placed.ghost.acts);
    }
  });
  it("keeps knockers outside and diggers in the garden", () => {
    const knocker = plan.find((p) => p.ghost.kind === "knocker");
    const digger = plan.find((p) => p.ghost.kind === "digger");
    expect(knocker && route(knocker).every((s) => s.spot[1] > 11)).toBe(true);
    expect(digger && route(digger).at(-1)?.spot[0]).toBeGreaterThan(14);
  });
});
