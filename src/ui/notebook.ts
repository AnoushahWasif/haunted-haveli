import { type Find, type FindId, FINDS, type Notebook, type Place, PLACES } from "../finds.ts";
import { count } from "../words.ts";
import { el, find } from "./dom.ts";

/** The field notebook, and the note that opens when something is found. */
export class NotebookPanel {
  /** What the open note is about. */
  open: FindId | null = null;
  private readonly note = find("#note", HTMLElement);
  private readonly dialog = find("#notebook", HTMLDialogElement);
  private readonly button = find("#open-notebook", HTMLButtonElement);
  private readonly book: Notebook;
  private readonly closed: () => void;

  constructor(book: Notebook, chosen: (id: FindId) => void, closed: () => void) {
    this.book = book;
    this.closed = closed;
    this.button.addEventListener("click", () => {
      this.fill(chosen);
      this.dialog.showModal();
      this.dialog.scrollTop = 0;
    });
    this.count();
  }

  get isBusy(): boolean {
    return this.dialog.open;
  }

  private count(): void {
    this.button.textContent = `Field notebook: ${this.book.size} of ${FINDS.length} found`;
  }

  private fill(chosen: (id: FindId) => void): void {
    find("#notebook-lists", HTMLElement).replaceChildren(...(Object.keys(PLACES) as Place[]).flatMap((place) => [
      el("h3", {}, PLACES[place]),
      el("ul", {}, ...FINDS.filter((f) => f.place === place).map(({ id, name, urdu, hint }) => {
        const has = this.book.has(id);
        const button = el("button", { type: "button", ...(has ? { class: "found" } : {}) },
          el("span", {}, has ? name : hint),
          has ? el("span", { lang: "ur", dir: "rtl" }, urdu) : el("span", { class: "go" }, "Show me"));
        button.addEventListener("click", () => {
          this.dialog.close();
          chosen(id);
        });
        return el("li", {}, button);
      })),
    ]));
  }

  show(id: FindId): void {
    const item: Find | undefined = FINDS.find((f) => f.id === id);
    if (!item) return;
    const isNew = !this.book.has(id);
    this.book.add(id);
    this.open = id;
    this.count();
    const close = el("button", { type: "button" }, "Close");
    close.addEventListener("click", () => this.close());
    const { menu, source } = item;
    this.note.replaceChildren(
      el("div", { class: "top" }, el("h2", { id: "note-title", tabindex: "-1" }, item.name), close),
      el("p", { class: "urdu", lang: "ur", dir: "rtl" }, item.urdu),
      el("p", {}, item.line),
      ...(menu ? [
        el("h3", {}, "What to order"),
        el("dl", {}, ...menu.dishes.map((d) => el("div", {}, el("dt", {}, d.name), el("dd", {}, `${d.from ? "from " : ""}Rs ${count(d.price)}`)))),
        el("p", { class: "small" }, `${menu.address}. Prices from ${menu.priced}, so they may have gone up. Not an advert.`),
      ] : []),
      el("p", { class: "small" }, "Source: ", el("a", { href: source.url, rel: "noopener noreferrer", target: "_blank" }, source.name)),
      el("p", { class: "small" }, `${isNew ? "New in your notebook. " : ""}${this.book.size} of ${FINDS.length} found.`),
    );
    this.note.hidden = false;
    this.note.scrollTop = 0;
    document.documentElement.classList.add("noting");
    find("#note-title", HTMLElement).focus({ preventScroll: true });
  }

  close(): void {
    if (!this.open) return;
    this.open = null;
    this.note.hidden = true;
    document.documentElement.classList.remove("noting");
    this.button.focus({ preventScroll: true });
    this.closed();
  }
}
