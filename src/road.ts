import type { Night } from "./night.ts";

// The road out of Lahore. Every trip is a real request to pass something on through the server.
// Like the house, what's on it depends only on the night and the time.

export const HEADINGS = ["web", "mail", "other"] as const;
export type Heading = (typeof HEADINGS)[number];

/** What the toll plaza lets out: everything, everything but email, or nothing. */
export type Toll = "open" | "mail" | "shut";

/** One vehicle stands for this many requests. */
export const EACH_TRIP = 50;
/** How long a vehicle takes to Islamabad, in seconds of the night. Half a minute on screen. */
const JOURNEY = 3600;
/** How far along the road the toll plaza is. */
export const TOLL_AT = 0.4;
const SLOT = 300;

export interface Trip {
  to: Heading;
  leaves: number;
}

export interface Vehicle {
  trip: number;
  to: Heading;
  /** 0 is Lahore, 1 is Islamabad. */
  along: number;
  /** Turned away at the toll, and on its way home. */
  back: boolean;
}

/** One vehicle for every EACH_TRIP requests, leaving when the middle one of them was made. */
export function planTrips(night: Night): Trip[] {
  const trips: Trip[] = [];
  for (const to of HEADINGS) {
    let before = 0;
    let next = EACH_TRIP / 2;
    night.road[to].forEach((asked, slot) => {
      while (asked && next <= before + asked) {
        trips.push({ to, leaves: (slot + (next - before) / asked) * SLOT });
        next += EACH_TRIP;
      }
      before += asked;
    });
  }
  return trips.sort((a, b) => a.leaves - b.leaves);
}

export const stops = (toll: Toll, to: Heading): boolean => toll === "shut" || (toll === "mail" && to === "mail");

export function vehiclesAt(trips: readonly Trip[], t: number, toll: Toll): Vehicle[] {
  const out: Vehicle[] = [];
  trips.forEach(({ to, leaves }, trip) => {
    const gone = (t - leaves) / JOURNEY;
    if (gone < 0 || gone > 1) return;
    if (!stops(toll, to)) out.push({ trip, to, along: gone, back: false });
    else if (gone <= TOLL_AT) out.push({ trip, to, along: gone, back: false });
    else if (gone < TOLL_AT * 2) out.push({ trip, to, along: TOLL_AT * 2 - gone, back: true });
  });
  return out;
}

/** Requests made so far, by where they were headed. */
export function askedBy(night: Night, t: number): Record<Heading, number> {
  const upTo = (counts: readonly number[]) =>
    Math.round(counts.reduce((sum, n, slot) => sum + n * Math.min(Math.max(t / SLOT - slot, 0), 1), 0));
  return { web: upTo(night.road.web), mail: upTo(night.road.mail), other: upTo(night.road.other) };
}
