import type { Night } from "../night.ts";
import { askedBy, HEADINGS, type Heading, stops, type Toll } from "../road.ts";
import { count } from "../words.ts";
import { el, find } from "./dom.ts";

const NAMES: Record<Heading, string> = { web: "Websites, by bus", mail: "Email servers, by truck", other: "Somewhere else, by rickshaw" };
const TOLLS: { id: Toll; name: string }[] = [
  { id: "open", name: "Open" },
  { id: "mail", name: "Stop email" },
  { id: "shut", name: "Closed" },
];

/** The road's panel: where everyone was going, and what the toll lets out. */
export class RoadPanel {
  private toll: Toll = "open";
  private shown = "";
  private readonly panel = find("#road", HTMLElement);
  private readonly list = find("#road-count", HTMLElement);
  private readonly result = find("#road-result", HTMLElement);
  private readonly who = find("#road-who", HTMLElement);
  private readonly buttons: HTMLButtonElement[];
  private readonly numbers = {} as Record<Heading, HTMLElement>;

  constructor(changed: (toll: Toll) => void, left: () => void) {
    this.buttons = TOLLS.map(({ id, name }) => {
      const button = el("button", { type: "button", "aria-pressed": String(id === this.toll) }, name);
      button.addEventListener("click", () => {
        this.toll = id;
        this.buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(TOLLS[i]?.id === id)));
        this.shown = "";
        changed(id);
      });
      return button;
    });
    find("#toll", HTMLElement).append(...this.buttons);
    this.list.append(...HEADINGS.map((to) => {
      this.numbers[to] = el("dd", {}, "0");
      return el("div", { class: to }, el("dt", {}, NAMES[to]), this.numbers[to]);
    }));
    find("#leave-road", HTMLButtonElement).addEventListener("click", left);
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  open(): void {
    this.panel.hidden = false;
    document.documentElement.classList.add("onroad");
    find("#road-title", HTMLElement).focus({ preventScroll: true });
  }

  close(): void {
    this.panel.hidden = true;
    document.documentElement.classList.remove("onroad");
  }

  update(night: Night, t: number): void {
    const asked = askedBy(night, t);
    const now = `${night.date} ${this.toll} ${asked.web} ${asked.mail} ${asked.other}`;
    if (now === this.shown) return;
    this.shown = now;
    const visitors = night.ghosts.filter((g) => g.through).length;
    this.who.textContent = `${count(visitors)} hackers used the house to reach other computers, so the attack looks like it came from here.`;
    let all = 0;
    let stopped = 0;
    for (const to of HEADINGS) {
      all += asked[to];
      if (stops(this.toll, to)) stopped += asked[to];
      this.numbers[to].textContent = count(asked[to]);
      this.numbers[to].parentElement?.classList.toggle("stopped", stops(this.toll, to));
    }
    this.result.textContent = this.toll === "open"
      ? `${count(all)} trips so far this night. Nothing stops them.`
      : `${count(stopped)} of ${count(all)} trips so far would have been turned back.`;
  }
}
