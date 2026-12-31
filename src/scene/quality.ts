/** What a device gets, stepped down when it can't keep up: sharpness, then the camera effects. */
const STEPS = [
  { ratio: 2, look: true },
  { ratio: 1.3, look: true },
  { ratio: 1.3, look: false },
  { ratio: 1, look: false },
  { ratio: 0.65, look: false },
];
const SLOW = 1 / 24;
const WATCH = 24;

export class Quality {
  private step = 0;
  private frames = 0;
  private spent = 0;

  /** Feed it every frame's length. True when the picture should get lighter. */
  tooSlow(dt: number): boolean {
    this.frames++;
    this.spent += dt;
    if (this.frames < WATCH) return false;
    const average = this.spent / this.frames;
    this.frames = 0;
    this.spent = 0;
    if (average <= SLOW || this.step === STEPS.length - 1) return false;
    this.step++;
    return true;
  }

  /** For a machine that draws 3D without a graphics chip. */
  startLow(): void {
    this.step = STEPS.length - 1;
  }

  /** Phones have the pixels of a laptop and a fraction of the power. */
  startPlain(): void {
    this.step = STEPS.findIndex((s) => !s.look);
  }

  ratio(device: number): number {
    return Math.min(device, STEPS[this.step]?.ratio ?? 1);
  }

  get look(): boolean {
    return STEPS[this.step]?.look ?? false;
  }

  /** Moving shadows go before the picture gets blurry. */
  get shadowsMove(): boolean {
    return this.step < 3;
  }
}
