import { clockTime, lasted } from "../clock.ts";
import type { Ghost, Night } from "../night.ts";
import { attackLink, count, KIND_WORDS, shortcut, times } from "../words.ts";
import { el } from "./dom.ts";

export function fillCard(card: HTMLElement, night: Night, ghost: Ghost, out: boolean, close: () => void): void {
  const words = KIND_WORDS[ghost.kind];
  const closer = el("button", { type: "button" }, "Close");
  closer.addEventListener("click", close);
  const crew = ghost.crew === undefined ? undefined : night.crews[ghost.crew];
  const facts = [
    `Came at ${clockTime(ghost.at)} and stayed ${lasted(ghost.stayed)}`,
    `${times(ghost.tries, "password try", "password tries")} in ${times(ghost.visits, "visit")} this night`,
    ghost.through ? shortcut(ghost.through) : null,
    crew ? `One of ${count(crew.machines)} computers that did the same thing tonight` : null,
  ];
  card.replaceChildren(
    el("div", { class: "top" }, el("h2", { id: "card-name", tabindex: "-1" }, words.name), closer),
    el("p", { class: "did" }, words.did),
    out ? el("p", { class: "out" }, "With your guard on, it never gets past the gate. This is what it did without one.") : "",
    el(
      "ul",
      { class: "facts" },
      ...facts.map((f) => (f ? el("li", {}, f) : null)),
      ghost.before
        ? el("li", { class: "regular" }, ghost.before === 1 ? "Was here on an earlier night too" : `Was here on ${ghost.before} earlier nights too`)
        : null,
    ),
  );
  const script = ghost.script === undefined ? undefined : night.scripts[ghost.script];
  if (script) {
    card.append(
      el("h3", {}, "What it typed"),
      el("ol", {}, ...script.steps.map((step) => el(
        "li",
        {},
        el("code", {}, step.typed),
        el("span", {}, `${step.words} `),
        ...(step.attack ?? []).map((id) => {
          const link = attackLink(id);
          return link
            ? el("a", { class: "attack", href: link, target: "_blank", rel: "noopener noreferrer", title: "This technique on MITRE ATT&CK" }, id)
            : null;
        }),
      ))),
    );
    if (script.more) card.append(el("p", {}, `And ${times(script.more, "more command")}.`));
  }
  card.hidden = false;
  card.scrollTop = 0;
}
