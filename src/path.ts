import type { Act } from "./night.ts";
import type { Placed } from "./plan.ts";

// Where a ghost is, and what it's doing, at any moment of its stay.

export type Spot = readonly [x: number, z: number];

export interface Pose {
  x: number;
  z: number;
  /** Direction it faces, radians around y. 0 looks towards the lane. */
  turn: number;
  /** What it's doing now, or null while it drifts to the next spot. */
  act: Act | null;
  /** Everything it has done up to now, this act included. */
  done: Act[];
  fade: number;
}

const GATE_OUT: Spot = [-3.6, 12.3];
const GATE_IN: Spot = [-3.6, 7.2];

const KNOCKING: Spot[] = [[-4.3, 11.9], [-2.9, 11.9], [-1.9, 13.3], [-5.8, 12.8]];
/** Where the ghosts a guard turned away stand about, by yard place. */
const TURNED_AWAY: Spot[] = [[-7.4, 11.9], [1.1, 12.1], [-7, 13.6], [0.1, 14], [-8.8, 12.9], [2.2, 13.4], [-3.6, 13.9]];
const LOOKING: Spot[] = [[-5.2, -4.4], [1.6, -4.6], [5.6, -3.4], [-6.3, 0.4], [6.3, 1], [-1.8, -3.4], [4, 4.6]];
/** Along the front wall, where the padlocks hang. */
const LOCKING: Spot[] = [[2.2, 7.6], [4.6, 7.7], [0.8, 6.7], [3.4, 6.4], [5.8, 6.8], [1.8, 5.8], [4.6, 5.5]];
const BOXES: Spot[] = [[4.6, -1.6], [5.8, 3.2], [3.2, 5.2], [-3.4, 2.6], [5.2, 6.2], [-4.2, -1.4], [2.4, -2.8]];
const SWEEPING: Spot[] = [[-2.4, 4.4], [2.8, 4], [0.6, 4.8], [-3.6, 0.4], [4.2, 0.6], [-0.8, -2.2], [2.6, -1.6]];
const DIGGING: Spot[] = [[15, 0.8], [17.4, 3.4], [15.4, 5.6], [18, 0], [19.6, 2.4], [15.2, -2.6], [18, 6.4]];

const pick = (spots: Spot[], place: number): Spot => spots[place % spots.length] ?? GATE_IN;

/** The spots a visit goes through, and what happens at each. */
export function route(placed: Placed): { spot: Spot; act: Act | null }[] {
  const { ghost, place } = placed;
  const early = ghost.kind === "peeker";
  if (placed.out) return [{ spot: pick(early ? KNOCKING : TURNED_AWAY, place), act: "knock" }];
  const stops: { spot: Spot; act: Act | null }[] = [];
  const outside = ghost.kind === "knocker" || ghost.kind === "peeker";
  for (const act of ghost.acts) {
    if (act === "knock") stops.push({ spot: outside ? pick(KNOCKING, place) : GATE_OUT, act });
    else if (act === "enter") stops.push({ spot: GATE_IN, act });
    else if (act === "look") stops.push({ spot: pick(LOOKING, place), act });
    else if (act === "lock") stops.push({ spot: pick(LOCKING, place), act });
    else if (act === "box") stops.push({ spot: pick(BOXES, place), act });
    else if (act === "sweep") stops.push({ spot: pick(SWEEPING, place), act });
    else if (act === "dig") stops.push({ spot: pick(DIGGING, place), act });
    else stops.push({ spot: [-3.6, -4.4], act: null }, { spot: [-3.6, -13], act });
  }
  return stops.length ? stops : [{ spot: GATE_OUT, act: null }];
}

const DRIFT = 0.45; // share of each leg spent moving; the rest is spent doing
const EDGE = 0.05; // share of the stay spent fading in, and out

const smooth = (t: number) => t * t * (3 - 2 * t);

export function poseAt(placed: Placed, t: number): Pose {
  const stops = route(placed);
  const progress = Math.min(Math.max((t - placed.from) / (placed.to - placed.from), 0), 1);
  // The last thing it did is its most telling, so it gets double time.
  const legs = stops.length + 1;
  const along = Math.min(progress * legs, legs - 1e-6);
  const i = Math.min(Math.floor(along), stops.length - 1);
  const part = along - i;
  const to = stops[i] ?? { spot: GATE_OUT, act: null };
  const previous = stops[i - 1]?.spot ?? ([to.spot[0] + (placed.place % 2 ? 3 : -3), 13.2] as const);
  const moving = part < DRIFT;
  const k = smooth(Math.min(part / DRIFT, 1));
  const x = previous[0] + (to.spot[0] - previous[0]) * k;
  const z = previous[1] + (to.spot[1] - previous[1]) * k;
  const dx = to.spot[0] - previous[0];
  const dz = to.spot[1] - previous[1];
  const heading = Math.hypot(dx, dz) < 0.05 ? 0 : Math.atan2(dx, dz);
  const facing: Record<Act, number> = {
    knock: Math.PI, enter: Math.PI, through: Math.PI, look: Math.PI * 0.85, sweep: 0.4, lock: 0.2, box: 0.5, dig: 0.6,
  };
  const turn = moving || !to.act ? heading : facing[to.act];
  const fade = Math.min(progress / EDGE, (1 - progress) / EDGE, 1);
  const done = stops.slice(0, moving ? i : i + 1).flatMap((s) => (s.act ? [s.act] : []));
  return { x, z, turn, act: moving ? null : to.act, done, fade: Math.max(fade, 0) };
}
