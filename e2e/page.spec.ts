import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** Anything the browser complains about, a blocked script or style included. */
function complaints(page: Page): string[] {
  const list: string[] = [];
  page.on("pageerror", (e) => list.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") list.push(m.text());
  });
  return list;
}

async function open(page: Page): Promise<void> {
  await page.goto("./");
  await expect(page.locator("html[data-ready='2019-10-31']")).toBeAttached();
  const look = page.getByRole("button", { name: "Look around" });
  if (await look.isVisible()) await look.click();
}

test("the first screen says what this is and starts the story", async ({ page }) => {
  await page.goto("./");
  const welcome = page.locator("#welcome");
  await expect(welcome).toContainText("This house is a computer. The ghosts are hackers.");
  await expect(page.locator("#controls")).toBeHidden();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Start the story" }).click();
  await expect(welcome).toBeHidden();
  await expect(page.getByRole("region", { name: "The story of this night" })).toContainText("Think of this house as a computer");
  await page.keyboard.press("Escape");
  await expect(page.locator("#controls")).toBeVisible();
});

test("the story asked for before the night has loaded starts by itself", async ({ page }) => {
  let go = (): void => {};
  const held = new Promise<void>((done) => (go = done));
  await page.route("**/nights/2019-10-31.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Start the story" }).click();
  await expect(page.locator("#story")).toBeHidden();
  go();
  await expect(page.locator("#story")).toBeVisible();
});

test("Halloween opens, plays and has no errors", async ({ page }) => {
  const errors = complaints(page);
  await open(page);
  await expect(page.getByRole("heading", { name: "Haunted Haveli" })).toBeVisible();
  const clock = page.locator("#time");
  const before = await clock.textContent();
  await expect(clock).not.toHaveText(before ?? "");
  expect(errors).toEqual([]);
});

test("the end of each night matches the recording", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  for (const [night, date, tries] of [
    ["31 October", "2019-10-31", "73,079"],
    ["30 October", "2019-10-30", "89,543"],
    ["1 November", "2019-11-01", "73,042"],
  ] as const) {
    await page.getByRole("button", { name: night, exact: true }).click();
    await expect(page.locator(`html[data-ready='${date}']`)).toBeAttached();
    await page.getByRole("slider", { name: "Time of night" }).focus();
    await page.keyboard.press("End");
    await expect(page.locator("#tries")).toHaveText(tries);
  }
});

test("a ghost opens with the keyboard, tells its story and closes", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const tag = page.locator("#names button").first();
  await tag.focus();
  const name = (await tag.textContent()) ?? "";
  await page.keyboard.press("Enter");
  await expect(page.locator("#card")).toBeVisible();
  await expect(page.locator("#card-name")).toHaveText(name);
  await expect(page.locator("#card-name")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#card")).toBeHidden();
  await expect(tag).toBeFocused();
});

test("the guest book opens any ghost, and its commands are shown as text", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Guest book" }).click();
  const book = page.getByRole("dialog", { name: "Guest book" });
  await book.getByRole("button", { name: /^Diggers/ }).click();
  await expect(book.locator("#book-list li").first()).toContainText("The Digger");
  await book.locator("#book-list button").first().click();
  await expect(book).toBeHidden();
  const card = page.locator("#card");
  await expect(card.getByRole("heading", { name: "The Digger" })).toBeVisible();
  await expect(card.locator("ol code").first()).not.toBeEmpty();
  await card.getByRole("button", { name: "Close" }).click();
  await expect(card).toBeHidden();
});

test("turning on guards keeps ghosts out", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("slider", { name: "Time of night" }).focus();
  await page.keyboard.press("End");
  await expect(page.locator("#boxes")).toHaveText("1,313");
  await page.getByRole("button", { name: "Guard the house" }).click();
  const result = page.locator("#guard-result");
  await expect(result).toContainText("446 computers got in");
  await page.getByRole("switch", { name: "Three wrong" }).click();
  await expect(result).toContainText("99 of the 446");
  await page.getByRole("switch", { name: "No boss" }).click();
  await expect(result).toContainText("331 of the 446");
  await expect(page.locator("#boxes")).toHaveText("6");
  await page.getByRole("switch", { name: "Keys only" }).click();
  await expect(result).toContainText("444 of the 446");
  await page.keyboard.press("Escape");
  await expect(page.locator("#guards")).toBeHidden();
  await expect(page.getByRole("button", { name: "Guards on: 3" })).toBeFocused();
});

test("the story runs from start to end and puts everything back", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const time = (await page.locator("#time").textContent()) ?? "";
  await page.getByRole("button", { name: "Tell me the story" }).click();
  const story = page.getByRole("region", { name: "The story of this night" });
  await expect(story).toContainText("fake server");
  for (let i = 0; i < 5; i++) await page.keyboard.press("Enter");
  await expect(story).toContainText("13,383 times");
  await expect(page.locator("html")).toHaveClass(/onroad/);
  await page.keyboard.press("Enter");
  await expect(story).toContainText("Close the toll");
  for (let i = 0; i < 2; i++) await page.keyboard.press("Enter");
  await expect(page.locator("html")).not.toHaveClass(/onroad/);
  await expect(story).toContainText("444 of the 446");
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Enter");
  await story.getByRole("button", { name: "Explore the house" }).click();
  await expect(story).toBeHidden();
  await expect(page.locator("#time")).toHaveText(time);
  await expect(page.getByRole("button", { name: "Guard the house" })).toBeVisible();
});

test("the road counts the trips, and a closed toll turns them back", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("slider", { name: "Time of night" }).focus();
  await page.keyboard.press("End");
  await page.getByRole("button", { name: "Follow the road" }).click();
  const road = page.getByRole("complementary", { name: "The road to Islamabad" });
  await expect(road).toContainText("38 hackers");
  await expect(page.locator("#status")).toBeEmpty();
  await expect(road.getByRole("heading", { name: "The road to Islamabad" })).toBeFocused();
  await expect(road.locator("#road-result")).toContainText("13,383 trips");
  await road.getByRole("button", { name: "Stop email" }).click();
  await expect(road.locator("#road-result")).toContainText("5,363 of 13,383");
  await road.getByRole("button", { name: "Closed" }).click();
  await expect(road.locator("#road-result")).toContainText("13,383 of 13,383");
  await expect(road.getByRole("link", { name: "Islamabad Open World" })).toHaveAttribute("href", "https://anoushahwasif.github.io/islamabad-open-world/");
  for (const stop of ["Lahore", "Toll plaza", "Islamabad"]) await road.getByRole("button", { name: stop, exact: true }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(road).toBeHidden();
  await expect(page.getByRole("button", { name: "Follow the road" })).toBeFocused();
});

test("something on the road can be found from the notebook, and stays found", async ({ page }) => {
  const errors = complaints(page);
  await open(page);
  const road = page.getByRole("complementary", { name: "The road to Islamabad" });
  const book = page.getByRole("dialog", { name: "Field notebook" });
  await page.getByRole("button", { name: "Follow the road" }).click();
  await road.getByRole("button", { name: "Field notebook: 0 of 16 found" }).click();
  const faults = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id);
  expect(await faults()).toEqual([]);
  await book.getByRole("button", { name: /Follow the smell of pulao/ }).click();
  const note = page.getByRole("complementary", { name: "Savour Foods" });
  await expect(note).toContainText("from Rs 490");
  await expect(note).toContainText("December 2026");
  await expect(note.getByRole("heading", { name: "Savour Foods" })).toBeFocused();
  await expect(road).toBeHidden();
  expect(await faults()).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(note).toBeHidden();
  await expect(road.getByRole("button", { name: "Field notebook: 1 of 16 found" })).toBeFocused();
  expect(errors).toEqual([]);
  await page.reload();
  await expect(page.locator("#open-notebook")).toHaveText("Field notebook: 1 of 16 found");
});

test("sound is off until asked for", async ({ page }) => {
  await open(page);
  const sound = page.getByRole("button", { name: "Sound" });
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
});

test("an attacker's HTML stays text", async ({ page }) => {
  await page.route("**/nights/2019-10-31.json", async (route) => {
    const night = await (await route.fetch()).json();
    for (const script of night.scripts) script.steps[0].typed = "<img src=x onerror=alert(1)><b>hi</b>";
    await route.fulfill({ json: night });
  });
  await open(page);
  await page.getByRole("button", { name: "Guest book" }).click();
  await page.getByRole("button", { name: /^Diggers/ }).click();
  await page.locator("#book-list button").first().click();
  await expect(page.locator("#card ol code").first()).toHaveText("<img src=x onerror=alert(1)><b>hi</b>");
  await expect(page.locator("#card img, #card b")).toHaveCount(0);
});

test("a night that won't load says so, and another can be picked", async ({ page }) => {
  let broken = true;
  await page.route("**/nights/2019-10-31.json", (route) => (broken ? route.fulfill({ status: 200, body: '{"version":1,"ghosts":[' }) : route.continue()));
  await page.goto("./");
  await expect(page.locator("#status")).toContainText("couldn’t be opened");
  broken = false;
  await page.getByRole("button", { name: "31 October", exact: true }).click();
  await expect(page.locator("html[data-ready='2019-10-31']")).toBeAttached();
  await expect(page.locator("#status")).toBeEmpty();
});

test("the house still opens when its photographs don't load", async ({ page }) => {
  let asked = 0;
  await page.route("**/surfaces/**", (route) => {
    asked++;
    return route.abort();
  });
  const crashes: string[] = [];
  page.on("pageerror", (e) => crashes.push(e.message));
  await open(page);
  await page.getByRole("button", { name: "Follow the road" }).click();
  await expect(page.locator("#road-result")).toContainText("trips so far");
  expect(asked).toBeGreaterThan(0);
  expect(crashes).toEqual([]);
});

test("the road still works when the animals and buses don't load", async ({ page }) => {
  const asked = new Set<string>();
  await page.route("**/models/**", (route) => {
    asked.add(new URL(route.request().url()).pathname.split("/").pop() ?? "");
    return route.abort();
  });
  const crashes: string[] = [];
  page.on("pageerror", (e) => crashes.push(e.message));
  await open(page);
  await page.getByRole("button", { name: "Follow the road" }).click();
  await expect.poll(() => [...asked].filter((f) => f.endsWith(".bin")).length).toBe(12);
  await page.getByRole("button", { name: "Field notebook: 0 of 16 found" }).click();
  await page.getByRole("dialog", { name: "Field notebook" }).getByRole("button", { name: /Two big eyes on an old wall/ }).click();
  await expect(page.getByRole("complementary", { name: "Spotted owlet" })).toContainText("1 of 16 found");
  expect(crashes).toEqual([]);
});

test("without 3D the guest book is the page", async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith("webgl") ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  await open(page);
  const book = page.getByRole("dialog", { name: "Guest book" });
  await expect(book).toBeVisible();
  await book.locator("#book-list button").first().click();
  await expect(page.locator("#card")).toBeVisible();
});

test("losing the graphics chip gives a message, and the picture comes back", async ({ page }) => {
  const crashes: string[] = [];
  page.on("pageerror", (e) => crashes.push(e.message));
  await open(page);
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas") as HTMLCanvasElement;
    const gl = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
    Object.assign(window, { giveBack: () => gl?.restoreContext() });
    gl?.loseContext();
  });
  await expect(page.locator("#status")).toContainText("stopped drawing the house");
  await expect(page.locator("#scene")).toBeHidden();
  await page.evaluate("giveBack()");
  await expect(page.locator("#status")).toBeEmpty();
  await expect(page.locator("#scene")).toBeVisible();
  expect(crashes).toEqual([]);
});

test("no accessibility faults on the page, a card or the dialogs", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const faults = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(await faults()).toEqual([]);
  await page.getByRole("button", { name: "About" }).click();
  expect(await faults()).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Guard the house" }).click();
  await page.getByRole("switch", { name: "Keys only" }).click();
  expect(await faults()).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Guest book" }).click();
  expect(await faults()).toEqual([]);
  await page.locator("#book-list button").first().click();
  await expect(page.locator("#card")).toBeVisible();
  expect(await faults()).toEqual([]);
});

test("nothing spills off the side", async ({ page }) => {
  await open(page);
  const boxes = await page.locator("header, #extras button, #counts, #controls, #controls button").evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right]));
  const width = page.viewportSize()?.width ?? 0;
  for (const [left, right] of boxes) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(width);
  }
});
