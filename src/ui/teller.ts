import type { Scene } from "../story.ts";
import { find } from "./dom.ts";

/** The story's caption, with its buttons. */
export class Teller {
  private scenes: Scene[] = [];
  private at = 0;
  private readonly box = find("#story", HTMLElement);
  private readonly words = find("#story-words", HTMLElement);
  private readonly step = find("#story-step", HTMLElement);
  private readonly back = find("#story-back", HTMLButtonElement);
  private readonly next = find("#story-next", HTMLButtonElement);
  private readonly show: (scene: Scene) => void;
  private readonly ended: () => void;

  constructor(show: (scene: Scene) => void, ended: () => void) {
    this.show = show;
    this.ended = ended;
    this.back.addEventListener("click", () => this.go(this.at - 1));
    this.next.addEventListener("click", () => this.go(this.at + 1));
    find("#story-leave", HTMLButtonElement).addEventListener("click", () => this.stop());
  }

  get telling(): boolean {
    return !this.box.hidden;
  }

  start(scenes: Scene[]): void {
    this.scenes = scenes;
    this.box.hidden = false;
    document.documentElement.classList.add("telling");
    this.go(0);
    this.next.focus({ preventScroll: true });
  }

  stop(): void {
    if (this.box.hidden) return;
    this.box.hidden = true;
    document.documentElement.classList.remove("telling");
    this.ended();
  }

  private go(at: number): void {
    const scene = this.scenes[at];
    if (!scene) return this.stop();
    this.at = at;
    const last = at === this.scenes.length - 1;
    this.words.textContent = scene.words;
    this.step.textContent = `${at + 1} of ${this.scenes.length}`;
    // Hiding a focused button would drop the keyboard's place on the page.
    if (at === 0 && document.activeElement === this.back) this.next.focus({ preventScroll: true });
    this.back.hidden = at === 0;
    this.next.textContent = last ? "Explore the house" : "Next";
    this.show(scene);
  }
}
