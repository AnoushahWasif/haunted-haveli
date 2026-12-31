import { readFileSync } from "node:fs";
import { type Night, parseNight } from "../src/night.ts";

/** A night as the site gets it. */
export const real = (date: string): Night =>
  parseNight(JSON.parse(readFileSync(`public/nights/${date}.json`, "utf8")));
