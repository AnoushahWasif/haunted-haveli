import * as THREE from "three";
import { clockTime, NIGHT_SECONDS } from "./clock.ts";
import { type FindId, Notebook, shelf } from "./finds.ts";
import { type Act, type Guard, loadNight, type Night, NightError, NIGHTS } from "./night.ts";
import { poseAt } from "./path.ts";
import { houseAt, PACE, type Placed, planNight, stayOf, withGuard } from "./plan.ts";
import { Ghosts } from "./scene/ghosts.ts";
import { GATE } from "./scene/haveli.ts";
import { LeftBehind } from "./scene/left.ts";
import { Stage, type Stop } from "./scene/stage.ts";
import { Watchman } from "./scene/watchman.ts";
import { GuardPanel } from "./ui/guards.ts";
import { NotebookPanel } from "./ui/notebook.ts";
import { GuestBook } from "./ui/book.ts";
import { fillCard } from "./ui/card.ts";
import { el, find } from "./ui/dom.ts";
import { Names } from "./ui/names.ts";
import { Sound } from "./sound.ts";
import { storyOf, type Switches } from "./story.ts";
import { planTrips, type Trip, vehiclesAt, type Toll } from "./road.ts";
import { RoadPanel } from "./ui/road.ts";
import { Teller } from "./ui/teller.ts";
import { Welcome } from "./ui/welcome.ts";
import { count } from "./words.ts";

const LAST = NIGHT_SECONDS;
const SPEEDS = [1, 4, 12];
/** Halloween opens a little into the night, with ghosts already in the house. */
const OPENING = 35 * 60;

const canvas = find("#scene", HTMLCanvasElement);
const card = find("#card", HTMLElement);
const clock = find("#clock", HTMLInputElement);
const time = find("#time", HTMLOutputElement);
const play = find("#play", HTMLButtonElement);
const speedButton = find("#speed", HTMLButtonElement);
const status = find("#status", HTMLParagraphElement);
const hint = find("#hint", HTMLParagraphElement);
const knocks = find("#knocks", SVGSVGElement);
const book = find("#book", HTMLDialogElement);
const about = find("#about", HTMLDialogElement);
const counts = {
  tries: find("#tries", HTMLElement),
  boxes: find("#boxes", HTMLElement),
  locks: find("#locks", HTMLElement),
  holes: find("#holes", HTMLElement),
};
const still = window.matchMedia("(prefers-reduced-motion: reduce)");

let night: Night | null = null;
/** The plan with nobody guarding the house, and the one now in use. */
let open: Placed[] = [];
let plan: Placed[] = [];
let guard: Guard | null = null;
let t = OPENING;
let playing = !still.matches;
let speed = 0;
let picked: number | null = null;
/** A ghost opened from the guest book may not have had a place on stage. It gets one. */
let guest: Placed | null = null;
let cameFrom: HTMLElement | null = null;
let loading: AbortController | null = null;

const found = new Notebook(shelf());
function openStage(): Stage | null {
  try {
    return new Stage(canvas, found);
  } catch {
    // No WebGL: the guest book has the same ghosts as a list.
    return null;
  }
}
const stage = openStage();
const ghosts = new Ghosts();
const left = stage ? new LeftBehind() : null;
const watchman = stage ? new Watchman() : null;
if (stage && left && watchman) stage.scene.add(ghosts.group, left.group, watchman.group);
const guardPanel = new GuardPanel((now) => {
  guard = now;
  plan = withGuard(open, guard);
  watchman?.show(guard);
}, () => stage?.goHome(still.matches));
const guestBook = new GuestBook((index) => {
  book.close();
  openGhost(index);
});
let toll: Toll = "open";
let trips: Trip[] = [];
const roadPanel = new RoadPanel(
  (now) => {
    toll = now;
    stage?.road?.setToll(now);
  },
  leaveRoad,
);
const notebook = new NotebookPanel(found, openFind, () => stage?.goHome(still.matches));
function openFind(id: FindId): void {
  notebook.show(id);
  stage?.peek(id, still.matches);
}
const OPENING_ROAD = "Opening the road…";
function openRoad(): void {
  if (!stage || !night) return;
  closeGhost();
  guardPanel.close(false);
  roadPanel.open();
  showRoad();
}
function showRoad(aside = true): void {
  const slow = window.setTimeout(() => (status.textContent = OPENING_ROAD), 250);
  void stage?.show("road", aside).finally(() => {
    clearTimeout(slow);
    if (status.textContent === OPENING_ROAD) status.textContent = "";
  });
}
function leaveRoad(): void {
  if (!roadPanel.isOpen) return;
  notebook.close();
  roadPanel.close();
  void stage?.show("house");
  find("#open-road", HTMLButtonElement).focus({ preventScroll: true });
}
const sound = new Sound();
/** What to put back when the story ends. */
let paused: { t: number; playing: boolean; guards: Switches; toll: Toll } | null = null;
const teller = new Teller(
  (scene) => {
    guardPanel.set(scene.guards);
    t = scene.t;
    document.documentElement.classList.toggle("onroad", !!scene.toll);
    if (scene.toll) {
      if (stage?.where !== "road") showRoad(false);
      toll = scene.toll;
      stage?.road?.setToll(toll);
      return;
    }
    if (stage?.where === "road") void stage.show("house");
    if (scene.look) stage?.goTo(scene.look.x, scene.look.z, window.innerWidth <= 700, still.matches);
    else stage?.goHome(still.matches);
  },
  () => {
    document.documentElement.classList.remove("onroad");
    if (stage?.where === "road") void stage.show("house");
    stage?.goHome(still.matches);
    if (paused) {
      toll = paused.toll;
      stage?.road?.setToll(toll);
      t = paused.t;
      guardPanel.set(paused.guards);
      setPlaying(paused.playing);
    }
    paused = null;
    find("#open-story", HTMLButtonElement).focus({ preventScroll: true });
  },
);
/** Someone asked for the story before the night had loaded. */
let storyWaits = false;
const welcome = new Welcome(
  () => (night ? startStory() : (storyWaits = true)),
  () => play.focus({ preventScroll: true }),
);
const names = new Names(find("#names", HTMLElement), openGhost);

function here(): Placed[] {
  const now = night ? houseAt(night, plan, t, guard).here : [];
  return guest && !now.some((p) => p.index === guest?.index) ? [...now, guest] : now;
}

function openGhost(index: number): void {
  const ghost = night?.ghosts[index];
  if (!night || !ghost) return;
  if (picked === null) cameFrom = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  teller.stop();
  guardPanel.close(false);
  picked = index;
  hint.hidden = true;
  document.documentElement.classList.add("reading");
  let placed = here().find((p) => p.index === index);
  if (!placed) {
    const to = ghost.at + stayOf(ghost);
    placed = plan.find((p) => p.index === index) ?? { ghost, index, place: index % 4, from: ghost.at, to };
    [placed] = withGuard([placed], guard) as [Placed];
    guest = placed;
    // Go to its last act, the one it's named after.
    t = Math.min(placed.to - (placed.to - placed.from) * 0.12, LAST);
  }
  fillCard(card, night, ghost, !!placed.out, closeGhost);
  card.querySelector<HTMLElement>("#card-name")?.focus({ preventScroll: true });
  const pose = poseAt(placed, t);
  stage?.goTo(pose.x, pose.z, window.innerWidth <= 700, still.matches);
}

function closeGhost(): void {
  if (picked === null) return;
  picked = null;
  guest = null;
  card.hidden = true;
  document.documentElement.classList.remove("reading");
  stage?.goHome(still.matches);
  const back = cameFrom?.isConnected ? cameFrom : play;
  back.focus({ preventScroll: true });
  cameFrom = null;
}

function setPlaying(on: boolean): void {
  playing = on;
  if (on && t >= LAST) t = 0;
  play.textContent = on ? "Pause" : "Play";
}

function setNightButtons(date: string): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>("#nights button")) {
    button.setAttribute("aria-pressed", String(button.dataset.date === date));
  }
}

function drawKnocks(data: Night): void {
  const most = Math.max(...data.knocks, 1);
  const bar = (n: number, i: number) => {
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const h = Math.sqrt(n / most) * 38;
    for (const [name, value] of Object.entries({ x: i + 0.1, width: 0.8, y: 40 - h, height: h })) rect.setAttribute(name, String(value));
    return rect;
  };
  knocks.replaceChildren(...data.knocks.map(bar));
}

async function chooseNight(date: string): Promise<void> {
  closeGhost();
  teller.stop();
  loading?.abort();
  const mine = new AbortController();
  loading = mine;
  setNightButtons(date);
  status.textContent = "Lighting the lamps…";
  try {
    const [loaded] = await Promise.all([loadNight(date, import.meta.env.BASE_URL, mine.signal), stage?.ready]);
    if (mine.signal.aborted) return;
    ghosts.clear();
    night = loaded;
    open = planNight(loaded);
    trips = planTrips(loaded);
    plan = withGuard(open, guard);
    t = OPENING;
    drawKnocks(loaded);
    guestBook.show(loaded);
    guardPanel.show(loaded);
    status.textContent = "";
    if (!stage) {
      document.documentElement.classList.add("flat");
      status.textContent = "This device can’t draw the house, so here is the guest book.";
      welcome.close();
      if (!book.open) book.showModal();
    } else if (storyWaits) startStory();
    storyWaits = false;
    document.documentElement.dataset.ready = date;
  } catch (problem) {
    if (mine.signal.aborted) return;
    night = null;
    storyWaits = false;
    welcome.close(); // the buttons to pick another night are behind it
    ghosts.clear();
    delete document.documentElement.dataset.ready;
    const why = problem instanceof NightError ? ` (${problem.message})` : "";
    status.textContent = `This night couldn’t be opened${why}. Pick a night above to try again.`;
  }
}

let shownBar = -1;
function showNumbers(data: Night): void {
  const house = houseAt(data, plan, t, guard);
  counts.tries.textContent = count(house.tries);
  counts.boxes.textContent = count(house.boxes);
  counts.locks.textContent = count(house.locks);
  counts.holes.textContent = count(house.holes);
  left?.update(house);
  const label = clockTime(t);
  if (time.value !== label) {
    time.value = label;
    clock.setAttribute("aria-valuetext", label);
  }
  if (document.activeElement !== clock || playing) clock.value = String(Math.round(t));
  const bar = Math.floor(t / 300);
  if (bar !== shownBar) {
    shownBar = bar;
    [...knocks.children].forEach((rect, i) => rect.classList.toggle("past", i <= bar));
  }
}

const head = new THREE.Vector3();
let before = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min((now - before) / 1000, 0.1);
  before = now;
  // nothing behind an open dialog needs drawing
  if (book.open || about.open || notebook.isBusy) return;
  if (night) {
    // The night waits while someone is reading.
    if (playing && picked === null) {
      t = Math.min(t + dt * PACE * (SPEEDS[speed] ?? 1), LAST);
      if (t >= LAST) setPlaying(false);
    }
    showNumbers(night);
    if (stage?.where === "road") {
      if (roadPanel.isOpen) roadPanel.update(night, t);
      else if (!still.matches) t = Math.min(t + dt * PACE, LAST); // the story stands still, but a road shouldn't
      stage.road?.update(vehiclesAt(trips, t, toll), now / 1000, still.matches);
      stage.road?.finds.update(now / 1000, still.matches, notebook.open);
      stage.draw(dt);
    } else if (stage) {
      const present = here();
      if (sound.on) {
        const doing = new Set(present.map((p) => poseAt(p, t).act).filter((a): a is Act => a !== null));
        sound.play(doing, (night.knocks[Math.floor(t / 300)] ?? 0) / Math.max(...night.knocks, 1));
      }
      ghosts.update(present, t, now / 1000, still.matches, picked);
      stage.draw(dt);
      names.update(present, (index) => {
        const at = ghosts.headOf(index, head);
        return at ? stage.onPage(at) : null;
      }, picked);
    }
  } else stage?.draw(dt);
}

for (const { date, name, note } of NIGHTS) {
  const button = el("button", { type: "button", "data-date": date, "aria-pressed": "false", title: note }, name);
  button.addEventListener("click", () => void chooseNight(date));
  find("#nights", HTMLElement).append(button);
}
play.addEventListener("click", () => setPlaying(!playing));
speedButton.addEventListener("click", () => {
  speed = (speed + 1) % SPEEDS.length;
  const x = SPEEDS[speed] ?? 1;
  speedButton.textContent = `${x}×`;
  speedButton.setAttribute("aria-label", `${x}× speed`);
});
clock.addEventListener("input", () => {
  closeGhostQuietly();
  t = Math.min(Number(clock.value), LAST);
});
function closeGhostQuietly(): void {
  if (picked === null) return;
  cameFrom = clock;
  closeGhost();
}
function startStory(): void {
  if (!night) return;
  closeGhost();
  guardPanel.close(false);
  hint.hidden = true;
  paused = { t, playing, guards: guardPanel.chosen, toll };
  setPlaying(false);
  teller.start(storyOf(night, open));
}
find("#open-story", HTMLButtonElement).addEventListener("click", startStory);
const soundButton = find("#sound", HTMLButtonElement);
soundButton.addEventListener("click", () => soundButton.setAttribute("aria-pressed", String(sound.toggle())));
document.addEventListener("visibilitychange", () => sound.rest(document.hidden));
find("#open-guards", HTMLButtonElement).addEventListener("click", () => {
  if (guardPanel.isOpen) return guardPanel.close();
  closeGhost();
  hint.hidden = true;
  guardPanel.open();
  // a phone shows only the top half, so bring the gate up into it
  if (window.innerWidth <= 700) stage?.goTo(GATE.x + 0.6, GATE.z + 1.6, true, still.matches);
});
find("#open-road", HTMLButtonElement).addEventListener("click", openRoad);
for (const button of document.querySelectorAll<HTMLButtonElement>("#stops button")) {
  button.addEventListener("click", () => stage?.visit(button.dataset.stop as Stop, still.matches));
}
find("#open-book", HTMLButtonElement).addEventListener("click", () => book.showModal());
find("#open-about", HTMLButtonElement).addEventListener("click", () => about.showModal());
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-close]")) {
  button.addEventListener("click", () => button.closest("dialog")?.close());
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || book.open || about.open || notebook.isBusy) return;
  if (welcome.isOpen) {
    welcome.close();
    play.focus({ preventScroll: true });
  } else if (notebook.open) notebook.close();
  else if (roadPanel.isOpen) leaveRoad();
  else if (teller.telling) teller.stop();
  else if (guardPanel.isOpen) guardPanel.close();
  else closeGhost();
});

// A tap picks a ghost; a drag turns the house. Tell them apart by how far the finger moved.
let down: { x: number; y: number } | null = null;
canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
canvas.addEventListener("pointerup", (e) => {
  if (!stage || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
  if (welcome.isOpen) return;
  if (roadPanel.isOpen) {
    const id = stage.road?.finds.at(stage.rayAt(e.clientX, e.clientY));
    if (id) openFind(id);
    else notebook.close();
    return;
  }
  if (stage.where === "road") return; // the story is there, and the ghosts are back at the house
  const index = ghosts.at(stage.rayAt(e.clientX, e.clientY));
  if (index === null) closeGhost();
  else openGhost(index);
});
canvas.addEventListener("pointermove", (e) => {
  if (!stage || e.pointerType !== "mouse" || e.buttons) return;
  const ray = stage.rayAt(e.clientX, e.clientY);
  const over = roadPanel.isOpen ? stage.road?.finds.at(ray) : stage.where === "house" ? ghosts.at(ray) : null;
  canvas.classList.toggle("over", over !== null && over !== undefined);
});
// A busy computer can take the graphics chip away. three.js puts the scene back when it returns.
const LOST = "This device stopped drawing the house. If it doesn’t come back in a moment, reload the page. The guest book still works.";
canvas.addEventListener("webglcontextlost", () => {
  canvas.classList.add("lost");
  status.textContent = LOST;
});
canvas.addEventListener("webglcontextrestored", () => {
  canvas.classList.remove("lost");
  if (status.textContent === LOST) status.textContent = "";
  stage?.resize();
});
window.addEventListener("resize", () => {
  stage?.resize();
  if (notebook.open) stage?.peek(notebook.open, true);
  else if (picked === null && !guardPanel.isOpen && !teller.telling) stage?.goHome(true);
});

setPlaying(playing);
void chooseNight("2019-10-31");
requestAnimationFrame(frame);
if (import.meta.env.DEV) Object.assign(window, { stage, setTime: (s: number) => (t = s), setPlaying, openGhost, plan: () => plan });
