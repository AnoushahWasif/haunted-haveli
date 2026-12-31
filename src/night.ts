// The night file, as the pipeline writes it. See pipeline/src/haunt/ghosts.py.

export const KINDS = ["digger", "giver", "locksmith", "wanderer", "through", "peeker", "knocker"] as const;
export type Kind = (typeof KINDS)[number];

export const ACTS = ["knock", "enter", "through", "look", "sweep", "lock", "box", "dig"] as const;
export type Act = (typeof ACTS)[number];

export interface Step {
  typed: string;
  words: string;
  act: Act;
  unknown?: boolean;
  attack?: string[];
}

export interface Script {
  steps: Step[];
  more?: number;
}

export interface Ghost {
  kind: Kind;
  /** Second of the night the visit shown began. */
  at: number;
  stayed: number;
  visits: number;
  tries: number;
  acts: Act[];
  script?: number;
  crew?: number;
  /** How many of the earlier nights this visitor was also here. */
  before?: number;
  through?: { asked: number; port: number };
}

export interface Night {
  version: 1;
  date: string;
  totals: { visitors: number; visits: number; tries: number; opened: number; silent: number };
  /** Password tries in each five minutes. */
  knocks: number[];
  /** When each thing was left behind, in seconds, sorted. */
  left: { box: number[]; lock: number[]; dig: number[] };
  /** [guess, visitors who tried it, tries] */
  names: [string, number, number][];
  passwords: [string, number, number][];
  crews: { machines: number; visits: number }[];
  ghosts: Ghost[];
  scripts: Script[];
}

export const NIGHTS = [
  { date: "2019-10-30", name: "30 October", note: "The night before Halloween" },
  { date: "2019-10-31", name: "31 October", note: "Halloween" },
  { date: "2019-11-01", name: "1 November", note: "The night after" },
] as const;

export class NightError extends Error {}

/** Enough checking that a damaged or half-loaded file fails here and not inside the scene. */
export function parseNight(data: unknown): Night {
  const night = data as Partial<Night> | null;
  if (!night || typeof night !== "object" || night.version !== 1) throw new NightError("not a night file");
  const { ghosts, scripts, knocks, left, totals, crews } = night;
  if (!Array.isArray(ghosts) || !Array.isArray(scripts) || !Array.isArray(crews) || !totals) {
    throw new NightError("the night file is missing parts");
  }
  if (!Array.isArray(knocks) || knocks.length !== 288) throw new NightError("the knocks are missing");
  if (!left || !Array.isArray(left.box) || !Array.isArray(left.lock) || !Array.isArray(left.dig)) {
    throw new NightError("what was left behind is missing");
  }
  for (const g of ghosts) {
    const known = KINDS.includes(g.kind) && Array.isArray(g.acts) && g.acts.every((a) => ACTS.includes(a));
    const placed = Number.isFinite(g.at) && g.at >= 0 && g.at < 86400;
    const told = g.script === undefined || Array.isArray(scripts[g.script]?.steps);
    if (!known || !placed || !told) throw new NightError("a ghost makes no sense");
  }
  return night as Night;
}

export async function loadNight(date: string, base: string, signal?: AbortSignal): Promise<Night> {
  const response = await fetch(`${base}nights/${date}.json`, signal ? { signal } : {});
  if (!response.ok) throw new NightError(`the night didn’t load (${response.status})`);
  return parseNight(await response.json());
}
