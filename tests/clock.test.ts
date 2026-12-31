import { describe, expect, it } from "vitest";
import { clockTime, lasted, NIGHT_SECONDS } from "../src/clock.ts";

describe("clockTime", () => {
  it("shows hours and minutes", () => {
    expect(clockTime(0)).toBe("00:00");
    expect(clockTime(2 * 3600 + 14 * 60 + 59)).toBe("02:14");
  });
  it("stays inside the night", () => {
    expect(clockTime(-5)).toBe("00:00");
    expect(clockTime(NIGHT_SECONDS)).toBe("23:59");
  });
});

describe("lasted", () => {
  it.each([
    [0.4, "less than a second"],
    [1, "1 second"],
    [38.2, "38 seconds"],
    [60, "1 minute"],
    [59.6, "1 minute"],
    [3599, "1 hour"],
    [7200, "2 hours"],
  ])("%d is %s", (seconds, words) => expect(lasted(seconds)).toBe(words));
});
