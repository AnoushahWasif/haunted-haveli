import { type Act, type Night, NIGHTS } from "./night.ts";
import { poseAt } from "./path.ts";
import type { Placed } from "./plan.ts";
import { count } from "./words.ts";

export type Switches = readonly ("block" | "root" | "keys")[];

export interface Scene {
  words: string;
  /** Time to set the clock to. */
  t: number;
  /** Where to look, or null for the whole house. */
  look: { x: number; z: number } | null;
  guards: Switches;
}

const GATE = { x: -3.2, z: 11.6 };

/** A moment from the middle of the night when someone is busy doing `act`, and where. */
function caught(plan: readonly Placed[], act: Act): { t: number; look: { x: number; z: number } } | null {
  for (const p of plan) {
    if (p.from < 36000 || !p.ghost.acts.includes(act)) continue;
    for (let part = 0.05; part < 0.95; part += 0.02) {
      const t = p.from + (p.to - p.from) * part;
      const pose = poseAt(p, t);
      if (pose.act === act) return { t, look: { x: pose.x, z: pose.z } };
    }
  }
  return null;
}

/** The night told in a few captions. Every number comes from the night itself. */
export function storyOf(night: Night, plan: readonly Placed[]): Scene[] {
  const { totals, left, guards } = night;
  const day = NIGHTS.find((n) => n.date === night.date)?.name ?? night.date;
  const start = 40000;
  const lock = caught(plan, "lock");
  const dig = caught(plan, "dig");
  const crew = [...night.crews].sort((a, b) => b.machines - a.machines)[0];
  const scenes: Scene[] = [
    {
      words: "This house stands for a fake server. Researchers left a set of them open on the internet and recorded everyone who tried to break in.",
      t: start, look: null, guards: [],
    },
    {
      words: `Each ghost is a real computer that came on ${day} 2019. Knocking is guessing a password. They guessed ${count(totals.tries)} times that day.`,
      t: start, look: GATE, guards: [],
    },
  ];
  if (lock) {
    scenes.push({ words: `${count(totals.entered)} computers got in. The lock was changed ${count(left.lock.length)} times, so the owner would be shut out and they could come back.`, t: lock.t, look: lock.look, guards: [] });
  }
  if (dig) {
    scenes.push({ words: `Then the garden. ${count(left.dig.length)} times, someone set up a program that makes crypto money on another person’s electricity.`, t: dig.t, look: dig.look, guards: [] });
  }
  if (crew) {
    scenes.push({ words: `Many of them are one and the same script. The biggest crew was ${count(crew.machines)} computers typing the same commands, ${count(crew.visits)} visits between them.`, t: 70000, look: null, guards: [] });
  }
  scenes.push(
    {
      words: `Could it have been stopped? Block an address after 3 wrong passwords, and ${count(totals.entered - guards.block.in)} of the ${count(totals.entered)} stay out.`,
      t: 70000, look: GATE, guards: ["block"],
    },
    {
      words: `Allow no passwords at all, only keys, and ${count(totals.entered - guards.keys.in)} of the ${count(totals.entered)} never get past the gate.`,
      t: 70000, look: GATE, guards: ["keys"],
    },
    { words: "That’s the story. Now it’s your house: tap a ghost to read what it typed, or try the guards yourself.", t: start, look: null, guards: [] },
  );
  return scenes;
}
