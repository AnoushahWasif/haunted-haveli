const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Wait for something, but not for ever. */
export const within = (ms: number, work: Promise<unknown>): Promise<unknown> => Promise.race([work, pause(ms)]);

/** Until the browser has nothing better to do. Safari has no idle callback. */
export const idle = (): Promise<void> =>
  new Promise((done) => {
    if ("requestIdleCallback" in window) requestIdleCallback(() => done(), { timeout: 4000 });
    else setTimeout(done, 400);
  });

let since = 0;
/** Lets the page draw a frame if this work has gone on for most of one. */
export async function breathe(): Promise<void> {
  if (performance.now() - since < 10) return;
  await new Promise(requestAnimationFrame);
  since = performance.now();
}
