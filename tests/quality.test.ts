import { describe, expect, it } from "vitest";
import { Quality } from "../src/scene/quality.ts";

const run = (q: Quality, dt: number, frames: number) => {
  let drops = 0;
  for (let i = 0; i < frames; i++) if (q.tooSlow(dt)) drops++;
  return drops;
};

describe("picture quality", () => {
  it("stays sharp while frames are quick", () => {
    const q = new Quality();
    expect(run(q, 1 / 60, 500)).toBe(0);
    expect(q.ratio(3)).toBe(2);
    expect(q.shadowsMove).toBe(true);
  });

  it("gets lighter when frames are slow, and stops at the last step", () => {
    const q = new Quality();
    expect(run(q, 0.1, 500)).toBe(4);
    expect(q.ratio(2)).toBeLessThan(1);
    expect(q.shadowsMove).toBe(false);
    expect(q.look).toBe(false);
  });

  it("starts a phone without camera effects, but with moving shadows", () => {
    const q = new Quality();
    expect(q.look).toBe(true);
    q.startPlain();
    expect(q.look).toBe(false);
    expect(q.shadowsMove).toBe(true);
  });

  it("can start light, for a machine with no graphics chip", () => {
    const q = new Quality();
    q.startLow();
    expect(q.shadowsMove).toBe(false);
    expect(run(q, 0.1, 200)).toBe(0);
  });

  it("ignores one long frame", () => {
    const q = new Quality();
    q.tooSlow(0.1);
    expect(run(q, 1 / 60, 200)).toBe(0);
  });
});
