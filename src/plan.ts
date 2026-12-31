import type { Ghost, Guard, Kind, Night } from "./night.ts";

// Real visits mostly last seconds and hundreds overlap. To be watchable, a ghost stays longer
// than it did, the longer the more it has to do, and only some are drawn at once. The counters
// always count everyone.

/** Seconds of night a second on screen takes at normal speed: a night in twelve minutes. */
export const PACE = 120;

export function stayOf(ghost: Ghost): number {
  return (18 + 6 * ghost.acts.length) * 60;
}
export const YARD_PLACES = 7;
export const GATE_PLACES = 4;

export interface Placed {
  ghost: Ghost;
  /** Index in the night's ghost list. */
  index: number;
  place: number;
  from: number;
  to: number;
  /** Kept out by a guard: it gets as far as the gate. */
  out?: true;
}

const AT_GATE: readonly Kind[] = ["knocker", "peeker"];
// Diggers are the crowd. Everyone else gets a place first, or they'd never be seen.
const FIRST: readonly Kind[] = ["giver", "through", "wanderer", "peeker"];

/** Who is drawn, where they stand, and when. The same night always gives the same plan. */
export function planNight(night: Night): Placed[] {
  const yard: Placed[][] = Array.from({ length: YARD_PLACES }, () => []);
  const gate: Placed[][] = Array.from({ length: GATE_PLACES }, () => []);
  const all = night.ghosts.map((ghost, index) => ({ ghost, index }));
  const order = [
    ...all.filter(({ ghost }) => FIRST.includes(ghost.kind)),
    ...all.filter(({ ghost }) => !FIRST.includes(ghost.kind)),
  ];
  for (const { ghost, index } of order) {
    const places = AT_GATE.includes(ghost.kind) ? gate : yard;
    // Leave one yard place free of the rare kinds so the crowd is never missing.
    const usable = places === yard && FIRST.includes(ghost.kind) ? places.length - 2 : places.length;
    const from = ghost.at;
    const to = from + stayOf(ghost);
    for (let i = 0; i < usable; i++) {
      // Turning which place is tried first spreads ghosts over the house.
      const place = (index + i) % usable;
      const taken = places[place];
      if (taken?.every((other) => to <= other.from || from >= other.to)) {
        taken.push({ ghost, index, place, from, to });
        break;
      }
    }
  }
  return [...yard, ...gate].flat().sort((a, b) => a.from - b.from || a.index - b.index);
}

/** The same plan with a guard at the gate. */
export function withGuard(plan: readonly Placed[], guard: Guard | null): Placed[] {
  return plan.map((p) => (guard && p.ghost.kept?.includes(guard) ? { ...p, out: true } : p));
}

/** How many of a sorted list of times are at or before `t`. */
export function countUpTo(times: readonly number[], t: number): number {
  let low = 0;
  let high = times.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((times[mid] ?? Infinity) <= t) low = mid + 1;
    else high = mid;
  }
  return low;
}

export interface House {
  tries: number;
  boxes: number;
  locks: number;
  holes: number;
  /** Everyone who has come so far, drawn or not. */
  visitors: number;
  /** Password tries per minute around now. */
  knocking: number;
  here: Placed[];
}

/** Everything about the house at one moment. Depends only on the night and the time, so the
 * clock can be dragged either way. A guard changes who gets in, never who comes or how often. */
export function houseAt(night: Night, plan: readonly Placed[], t: number, guard: Guard | null = null): House {
  const left = guard ? night.guards[guard].left : night.left;
  const slot = Math.min(Math.floor(t / 300), night.knocks.length - 1);
  const now = night.knocks[slot] ?? 0;
  let tries = 0;
  for (let i = 0; i < slot; i++) tries += night.knocks[i] ?? 0;
  tries += Math.round(now * Math.min((t - slot * 300) / 300, 1));
  return {
    tries,
    boxes: countUpTo(left.box, t),
    locks: countUpTo(left.lock, t),
    holes: countUpTo(left.dig, t),
    visitors: night.ghosts.reduce((n, g) => n + (g.at <= t ? 1 : 0), 0),
    knocking: Math.round(now / 5),
    here: plan.filter((p) => p.from <= t && t < p.to),
  };
}
