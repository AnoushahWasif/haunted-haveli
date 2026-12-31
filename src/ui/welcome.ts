import { find } from "./dom.ts";

/** What the page says before anything else: what this is, and one way in. It's in the HTML, so it
 * can be read while the house is still loading. */
export class Welcome {
  private readonly box = find("#welcome", HTMLElement);

  constructor(story: () => void, look: () => void) {
    find("#welcome-story", HTMLButtonElement).addEventListener("click", () => {
      this.close();
      story();
    });
    find("#welcome-look", HTMLButtonElement).addEventListener("click", () => {
      this.close();
      look();
    });
  }

  get isOpen(): boolean {
    return !this.box.hidden;
  }

  close(): void {
    this.box.hidden = true;
    document.documentElement.classList.remove("welcoming");
  }
}
