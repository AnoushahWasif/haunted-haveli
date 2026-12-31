/** Picture sharpness, stepped down when a device can't keep up. */
const STEPS = [2, 1.3, 1, 0.65];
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

  ratio(device: number): number {
    return Math.min(device, STEPS[this.step] ?? 1);
  }

  /** Moving shadows are the first thing to go. */
  get shadowsMove(): boolean {
    return this.step < 2;
  }
}
