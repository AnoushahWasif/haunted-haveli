import { KIND_WORDS } from "../words.ts";
import type { Placed } from "../plan.ts";
import { el } from "./dom.ts";

export interface At { x: number; y: number }

/** Name tags over the ghosts. They're real buttons, so a keyboard can reach every ghost. */
export class Names {
  private readonly tags = new Map<number, HTMLButtonElement>();
  private readonly holder: HTMLElement;
  private readonly pick: (index: number) => void;

  constructor(holder: HTMLElement, pick: (index: number) => void) {
    this.holder = holder;
    this.pick = pick;
  }

  update(here: readonly Placed[], where: (index: number) => At | null, picked: number | null): void {
    const present = new Set(here.map((p) => p.index));
    for (const [index, tag] of this.tags) {
      if (present.has(index)) continue;
      tag.remove();
      this.tags.delete(index);
    }
    const taken: { x: number; y: number; w: number }[] = [];
    // The picked ghost's tag is placed first, so it's never the one hidden.
    const order = [...here].sort((a, b) => Number(b.index === picked) - Number(a.index === picked));
    for (const { index, ghost } of order) {
      let tag = this.tags.get(index);
      if (!tag) {
        tag = el("button", { type: "button" }, KIND_WORDS[ghost.kind].name);
        tag.addEventListener("click", () => this.pick(index));
        this.holder.append(tag);
        this.tags.set(index, tag);
      }
      const at = where(index);
      const w = tag.offsetWidth;
      const crowded = !at || taken.some((o) => Math.abs(o.x - at.x) < (o.w + w) / 2 + 4 && Math.abs(o.y - at.y) < 30);
      tag.classList.toggle("crowded", crowded);
      tag.classList.toggle("picked", index === picked);
      if (!at) continue;
      if (!crowded) taken.push({ x: at.x, y: at.y, w });
      tag.style.transform = `translate(${Math.round(at.x - w / 2)}px, ${Math.round(at.y - 28)}px)`;
    }
  }
}
