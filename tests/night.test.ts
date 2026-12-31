import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NIGHTS, type Night, NightError, parseNight } from "../src/night.ts";

export const real = (date: string): Night =>
  parseNight(JSON.parse(readFileSync(`public/nights/${date}.json`, "utf8")));

const good = () => JSON.parse(readFileSync("public/nights/2019-10-31.json", "utf8"));

describe("the published nights", () => {
  it.each(NIGHTS.map((n) => n.date))("%s reads, and its counts agree with each other", (date) => {
    const night = real(date);
    expect(night.date).toBe(date);
    expect(night.knocks.reduce((a, b) => a + b, 0)).toBe(night.totals.tries);
    expect(night.ghosts.length + night.totals.silent).toBe(night.totals.visitors);
    for (const times of Object.values(night.left)) expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it.each(NIGHTS.map((n) => n.date))("%s holds no address, live link or long key", (date) => {
    const text = readFileSync(`public/nights/${date}.json`, "utf8");
    expect(text).not.toMatch(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    expect(text).not.toMatch(/(?:https?|ftp):\/\/(?!\[address\])/i);
    expect(text).not.toMatch(/[A-Za-z0-9+/]{40,}/);
  });
});

describe("parseNight", () => {
  it.each<[string, (n: any) => void]>([
    ["another version", (n) => (n.version = 2)],
    ["no ghosts", (n) => delete n.ghosts],
    ["knocks cut short", (n) => n.knocks.pop()],
    ["a kind it doesn't know", (n) => (n.ghosts[0].kind = "vampire")],
    ["an act it doesn't know", (n) => n.ghosts[0].acts.push("fly")],
    ["a time after midnight", (n) => (n.ghosts[0].at = 90000)],
    ["a script that isn't there", (n) => (n.ghosts[0].script = 9999)],
    ["nothing left behind", (n) => delete n.left.dig],
  ])("refuses %s", (_, damage) => {
    const night = good();
    damage(night);
    expect(() => parseNight(night)).toThrow(NightError);
  });

  it.each([null, 7, "night", []])("refuses %j", (data) => expect(() => parseNight(data)).toThrow(NightError));
});
