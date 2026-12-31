import type { Ghost, Kind } from "./night.ts";

export const KIND_WORDS: Record<Kind, { name: string; many: string; did: string }> = {
  digger: { name: "The Digger", many: "Diggers", did: "Got in and set up a crypto miner, to make money on someone else’s electricity." },
  giver: { name: "The Gift Giver", many: "Gift Givers", did: "Got in and left files nobody asked for." },
  locksmith: { name: "The Locksmith", many: "Locksmiths", did: "Got in and changed the lock, so it can come back and the owner can’t." },
  wanderer: { name: "The Wanderer", many: "Wanderers", did: "Got in and looked around." },
  through: { name: "The Shortcut Taker", many: "Shortcut Takers", did: "Used the house as a shortcut, so what it does elsewhere looks like it came from here." },
  peeker: { name: "The Peeker", many: "Peekers", did: "Found a password that works, looked in, and left without touching anything." },
  knocker: { name: "The Knocker", many: "Knockers", did: "Tried passwords at the gate and never got in." },
};

const PORTS: Record<number, string> = {
  25: "send email", 465: "send email", 587: "send email", 2525: "send email",
  80: "open websites", 443: "open websites", 22: "log in to other servers",
};

export const count = (n: number): string => n.toLocaleString("en-US");

export function times(n: number, one: string, many = `${one}s`): string {
  return `${count(n)} ${n === 1 ? one : many}`;
}

export function shortcut(through: NonNullable<Ghost["through"]>): string {
  const why = PORTS[through.port];
  return `Asked the house to pass on ${times(through.asked, "message")}, mostly ${why ? `to ${why}` : `on port ${through.port}`}`;
}

/** ATT&CK's page for a technique id such as T1110.001, or null if the id is malformed. */
export function attackLink(id: string): string | null {
  return /^T\d{4}(\.\d{3})?$/.test(id) ? `https://attack.mitre.org/techniques/${id.replace(".", "/")}/` : null;
}
