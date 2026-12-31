import type { Guard, Night } from "../night.ts";
import type { Switches } from "../story.ts";
import { count } from "../words.ts";
import { el, find } from "./dom.ts";

const SWITCHES = [
  { id: "block", name: "Three wrong and you’re out", note: "A server stops answering an address after 3 wrong passwords, for the rest of the day." },
  { id: "root", name: "No boss at the gate", note: "Nobody may log in as root, the account that can do everything." },
  { id: "keys", name: "Keys only", note: "No passwords at all. You need a key file that can’t be guessed." },
] as const;
type Switch = (typeof SWITCHES)[number]["id"];

/** Which recorded answer goes with the switches that are on. */
export function guardFor(on: ReadonlySet<Switch>): Guard | null {
  if (on.has("keys")) return "keys";
  if (on.has("block") && on.has("root")) return "both";
  return on.has("block") ? "block" : on.has("root") ? "root" : null;
}

/** The defences panel: switches, and what they would have changed that night. */
export class GuardPanel {
  private readonly on = new Set<Switch>();
  private night: Night | null = null;
  private readonly panel = find("#guards", HTMLElement);
  private readonly opener = find("#open-guards", HTMLButtonElement);
  private readonly bar = find("#guard-bar", HTMLElement);
  private readonly result = find("#guard-result", HTMLElement);
  private readonly saved = find("#guard-saved", HTMLElement);
  private readonly changed: (guard: Guard | null) => void;
  private readonly left: () => void;

  constructor(changed: (guard: Guard | null) => void, left: () => void) {
    this.changed = changed;
    this.left = left;
    find("#guard-switches", HTMLElement).append(
      ...SWITCHES.map(({ id, name, note }) => {
        const button = el(
          "button",
          { type: "button", role: "switch", "aria-checked": "false", "aria-describedby": `about-${id}` },
          el("span", { class: "name" }, name),
          el("span", { class: "knob", "aria-hidden": "true" }),
        );
        button.addEventListener("click", () => {
          if (!this.on.delete(id)) this.on.add(id);
          button.setAttribute("aria-checked", String(this.on.has(id)));
          this.tell();
          this.changed(guardFor(this.on));
        });
        return el("li", {}, button, el("p", { id: `about-${id}` }, note));
      }),
    );
    find("#close-guards", HTMLButtonElement).addEventListener("click", () => this.close());
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  /** Turn exactly these on, as the story does. */
  set(switches: Switches): void {
    this.on.clear();
    for (const id of switches) this.on.add(id);
    this.panel.querySelectorAll('[role="switch"]').forEach((button, i) => {
      const id = SWITCHES[i]?.id;
      button.setAttribute("aria-checked", String(!!id && this.on.has(id)));
    });
    this.tell();
    this.changed(guardFor(this.on));
  }

  get chosen(): Switches {
    return [...this.on];
  }

  show(night: Night): void {
    this.night = night;
    this.tell();
  }

  open(): void {
    this.panel.hidden = false;
    document.documentElement.classList.add("guarding");
    this.opener.setAttribute("aria-expanded", "true");
    this.panel.querySelector<HTMLButtonElement>('[role="switch"]')?.focus({ preventScroll: true });
  }

  close(refocus = true): void {
    if (this.panel.hidden) return;
    this.panel.hidden = true;
    document.documentElement.classList.remove("guarding");
    this.left();
    this.opener.setAttribute("aria-expanded", "false");
    if (refocus) this.opener.focus({ preventScroll: true });
  }

  private tell(): void {
    const { night } = this;
    if (!night) return;
    const guard = guardFor(this.on);
    const came = night.totals.entered;
    const inside = guard ? night.guards[guard].in : came;
    this.opener.textContent = guard ? `Guards on: ${this.on.size}` : "Guard the house";
    this.opener.classList.toggle("on", guard !== null);
    // set from script: the page's CSP allows no style attributes
    this.bar.style.setProperty("--in", String(came ? inside / came : 0));
    this.result.replaceChildren(
      ...(guard
        ? [el("strong", {}, count(came - inside)), ` of the ${count(came)} computers that got in this night would have been kept out.`]
        : [el("strong", {}, count(came)), " computers got in this night. Turn on a guard to see who it stops."]),
    );
    const { left } = night;
    const now = guard ? night.guards[guard].left : left;
    this.saved.textContent = guard
      ? `Boxes ${count(left.box.length)} → ${count(now.box.length)}. Locks changed ${count(left.lock.length)} → ${count(now.lock.length)}. Holes ${count(left.dig.length)} → ${count(now.dig.length)}.${guard === "keys" && inside ? ` The ${inside} still inside came before midnight, so their login isn’t in this night.` : ""}`
      : "";
  }
}
