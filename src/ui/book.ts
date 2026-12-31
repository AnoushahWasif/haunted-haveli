import { clockTime } from "../clock.ts";
import { type Ghost, type Kind, KINDS, type Night } from "../night.ts";
import { count, KIND_WORDS, times } from "../words.ts";
import { el, find } from "./dom.ts";

const PAGE = 60;

export function summary(ghost: Ghost): string {
  const parts = [times(ghost.tries, "password try", "password tries")];
  if (ghost.visits > 1) parts.push(times(ghost.visits, "visit"));
  if (ghost.before) parts.push("came before");
  return parts.join(", ");
}

/** The night as a list: the same ghosts without the 3D, all of them. */
export class GuestBook {
  private night: Night | null = null;
  private only: Kind | null = null;
  private shown = PAGE;
  private readonly list = find("#book-list", HTMLOListElement);
  private readonly more = find("#book-more", HTMLButtonElement);
  private readonly kinds = find("#book-kinds", HTMLDivElement);
  private readonly pick: (index: number) => void;

  constructor(pick: (index: number) => void) {
    this.pick = pick;
    this.more.addEventListener("click", () => {
      const from = this.shown;
      this.shown += PAGE;
      this.fill();
      this.list.querySelectorAll("button")[from]?.focus();
    });
  }

  show(night: Night): void {
    this.night = night;
    this.only = null;
    this.shown = PAGE;
    const { totals } = night;
    find("#book-sum", HTMLParagraphElement).textContent =
      `${count(totals.visitors)} computers came. ${count(night.ghosts.length)} tried something, and ${count(totals.silent)} knocked once and left without a word.`;
    find("#book-passwords", HTMLOListElement).replaceChildren(
      ...night.passwords.map(([word, visitors]) => el("li", {}, el("code", {}, word), ` tried by ${count(visitors)} computers`)),
    );
    this.fill();
  }

  private fill(): void {
    const { night } = this;
    if (!night) return;
    const chosen = night.ghosts.map((ghost, index) => ({ ghost, index })).filter(({ ghost }) => !this.only || ghost.kind === this.only);
    const kindButton = (kind: Kind | null, label: string, n: number) => {
      const button = el("button", { type: "button", "aria-pressed": String(this.only === kind) }, `${label} ${count(n)}`);
      button.addEventListener("click", () => {
        this.only = kind;
        this.shown = PAGE;
        this.fill();
        this.kinds.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
      });
      return button;
    };
    this.kinds.replaceChildren(
      kindButton(null, "Everyone", night.ghosts.length),
      ...KINDS.map((k) => kindButton(k, KIND_WORDS[k].many, night.ghosts.filter((g) => g.kind === k).length)),
    );
    this.list.replaceChildren(
      ...chosen.slice(0, this.shown).map(({ ghost, index }) => {
        const row = el(
          "button",
          { type: "button" },
          el("span", {}, clockTime(ghost.at)),
          el("b", {}, KIND_WORDS[ghost.kind].name),
          el("span", {}, summary(ghost)),
        );
        row.addEventListener("click", () => this.pick(index));
        return el("li", {}, row);
      }),
    );
    this.more.hidden = chosen.length <= this.shown;
  }
}
