import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { FindId, Notebook } from "../finds.ts";
import { buildHaveli } from "./haveli.ts";
import { models } from "./models.ts";
import { Quality } from "./quality.ts";
import { Road } from "./road.ts";
import type { Look } from "./look.ts";
import { HAZE, nightSky } from "./sky.ts";
import { photographs } from "./surfaces.ts";
import { breathe, idle, within } from "./wait.ts";

const HOME = { eye: new THREE.Vector3(33, 31, 50.5), look: new THREE.Vector3(3.6, 4.6, 1) };
/** A tall phone looks at the house and leaves the garden for a drag or a tap. */
const HOME_TALL = { eye: new THREE.Vector3(30, 40, 54), look: new THREE.Vector3(1.5, 1, 1.5) };

/** Places on the road, and how far back to stand for each. */
const STOPS = {
  all: { at: new THREE.Vector3(3, 0, 0), back: 138 },
  lahore: { at: new THREE.Vector3(-34, 4, -4), back: 58 },
  toll: { at: new THREE.Vector3(-10, 2, 12), back: 34 },
  islamabad: { at: new THREE.Vector3(42, 5, -6), back: 54 },
} as const;
export type Stop = keyof typeof STOPS;

/** Materials compiled side by side. */
const AT_ONCE = 16;

export type View = "house" | "road";

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 420);
  readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly quality = new Quality();
  private readonly chipless = withoutChip();
  private rested = 0;
  private readonly canvas: HTMLCanvasElement;
  /** Hides where the neighbourhood stops. */
  private readonly haze = new THREE.Fog(HAZE, 80, 140);
  private readonly roadHaze = new THREE.Fog(HAZE, 120, 230);
  private look: Look | null = null;
  private readonly sky = nightSky();
  private view: View = "house";
  /** A panel covers part of the road, so the view moves over. */
  private aside = true;
  private stop: Stop = "all";
  /** Built while the house is being looked at, or when someone goes there first. */
  road: Road | null = null;
  private roadOpens: Promise<void> | null = null;
  private roadReady = false;
  private houseReady = false;
  /** Settles when the house can be drawn without stopping the page. */
  readonly ready: Promise<void>;
  private flight: { eye: THREE.Vector3; look: THREE.Vector3 } | null = null;

  private readonly notebook: Notebook;

  constructor(canvas: HTMLCanvasElement, notebook: Notebook) {
    this.notebook = notebook;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.chipless });
    if (this.chipless) this.quality.startLow();
    else if (window.matchMedia("(pointer: coarse)").matches) this.quality.startPlain();
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = this.quality.shadowsMove;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.scene.background = this.sky;
    const light = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = light.fromEquirectangular(this.sky).texture;
    this.scene.environmentIntensity = 1.4;
    light.dispose();
    this.scene.fog = this.haze;
    this.scene.add(buildHaveli(), ...lighting());

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, screenSpacePanning: false });
    this.limit();
    this.controls.addEventListener("start", () => (this.flight = null));
    this.resize();
    this.goHome(true);
    this.ready = this.openHouse();
    if (this.quality.look) void this.lookAhead();
  }

  /** The effects come first because they decide how every material is compiled. */
  private async openHouse(): Promise<void> {
    if (!this.chipless) {
      await within(3000, this.dress());
      await within(8000, this.compile(this.scene)).catch(() => undefined); // then it compiles as it draws
    }
    this.houseReady = true;
    this.rested = 1;
  }

  /** The camera effects. Without them it's the same scene, plainer. */
  private async dress(): Promise<void> {
    if (!this.quality.look) return;
    try {
      const { Look } = await import("./look.ts");
      if (!this.quality.look) return; // it got slow in the meantime
      this.look = new Look(this.renderer, this.scene, this.camera);
      this.resize();
    } catch {
      this.look = null;
    }
  }

  /** Get the road ready while nobody is waiting for it. Phones don't: it's a few megabytes. */
  private async lookAhead(): Promise<void> {
    await this.ready;
    await photographs();
    await idle();
    void this.openRoad();
  }

  private openRoad(): Promise<void> {
    this.roadOpens ??= this.buildRoad();
    return this.roadOpens;
  }

  /** The slow part is the graphics driver compiling the materials. Drawing straight away would
   * stop the page until it's done, so they're handed over first and nothing is drawn till then. */
  private async buildRoad(): Promise<void> {
    const road = new Road(this.notebook);
    this.road = road;
    road.scene.background = this.sky;
    road.scene.environment = this.scene.environment;
    road.scene.environmentIntensity = 1.4;
    road.scene.fog = this.roadHaze;
    if (!this.chipless) {
      await this.ready;
      await within(1500, Promise.all([photographs(), models()]));
      await within(6000, this.compile(road.scene)).catch(() => undefined); // then it compiles as it draws
    }
    this.roadReady = true;
    this.rested = 1;
  }

  private async compile(scene: THREE.Scene): Promise<void> {
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    const pictures = new Set<THREE.Texture>();
    const { programs } = this.renderer.info;
    let compiling: Promise<unknown>[] = [];
    let asked = programs?.length ?? 0;
    for (const mesh of meshes) {
      // a material is compiled for where it will be drawn
      this.renderer.setRenderTarget(this.look?.canvas ?? null);
      compiling.push(this.renderer.compileAsync(mesh, this.camera, scene));
      this.renderer.setRenderTarget(null);
      // Handing over all of them at once took up to 200 MB more, on laptops that may not have it.
      if ((programs?.length ?? 0) - asked >= AT_ONCE) {
        await Promise.all(compiling);
        compiling = [];
        asked = programs?.length ?? 0;
      }
      for (const material of [mesh.material].flat()) {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture && !value.isRenderTargetTexture) pictures.add(value);
      }
      await breathe();
    }
    for (const picture of pictures) {
      this.renderer.initTexture(picture);
      await breathe();
    }
    await Promise.all(compiling);
  }

  private limit(): void {
    const house = this.view === "house";
    Object.assign(this.controls, {
      minPolarAngle: 0.5, maxPolarAngle: house ? 1.22 : 1.32,
      minAzimuthAngle: house ? -0.6 : -0.7, maxAzimuthAngle: house ? 1.05 : 0.7,
      minDistance: house ? 16 : 10,
    });
  }

  get where(): View {
    return this.view;
  }

  visit(stop: Stop, now = false): void {
    this.stop = stop;
    this.goHome(now);
  }

  /** Go to the road, or back to the house. Done when there is something to see. */
  async show(view: View, aside = true): Promise<void> {
    this.aside = aside;
    const ready = view === "road" ? this.openRoad() : undefined;
    this.view = view;
    this.stop = "all";
    this.limit();
    this.resize();
    this.goHome(true);
    this.renderer.shadowMap.needsUpdate = true;
    this.rested = 1;
    await ready;
  }

  /** Go up close to something on the road. */
  peek(id: FindId, now = false): void {
    if (!this.road) return;
    const { at, back } = this.road.finds.whereIs(id);
    this.fly(this.beside(at, back), now);
  }

  /** Stand back from a spot, leaving room for the panel. */
  private beside(at: THREE.Vector3, back: number): { eye: THREE.Vector3; look: THREE.Vector3 } {
    const { aspect } = this.camera;
    const tall = aspect < 0.8;
    const far = tall ? back * 1.7 : back * Math.max(1, 1.6 / aspect);
    // The panel covers the right of a wide screen and the bottom of a phone.
    const look = at.clone().add(tall ? new THREE.Vector3(0, -far * 0.13, far * 0.1) : this.aside ? new THREE.Vector3(far * 0.13, 0, 0) : new THREE.Vector3(0, -far * 0.04, 0));
    return { eye: look.clone().add(new THREE.Vector3(0.05, 0.46, 0.89).multiplyScalar(far)), look };
  }

  private home(): { eye: THREE.Vector3; look: THREE.Vector3 } {
    const { aspect } = this.camera;
    if (this.view === "road") {
      const { at, back } = STOPS[aspect < 0.8 && this.stop === "all" ? "toll" : this.stop];
      return this.beside(at, back);
    }
    const { eye, look } = aspect < 0.8 ? HOME_TALL : HOME;
    const back = aspect < 0.8 ? 0.98 * Math.max(1, 0.62 / aspect) : 1.02 * Math.max(1, 1.45 / aspect);
    return { eye: eye.clone().sub(look).multiplyScalar(back).add(look), look: look.clone() };
  }

  resize(): void {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.renderer.setPixelRatio(this.quality.ratio(window.devicePixelRatio));
    this.renderer.setSize(w, h, false);
    const ratio = this.renderer.getPixelRatio();
    this.look?.setSize(Math.round(w * ratio), Math.round(h * ratio));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.rested = 1; // a new size wipes the picture, so the next frame has to draw
    this.controls.maxDistance = this.view === "road" ? 190 : this.home().eye.distanceTo(this.home().look) * 1.25;
  }

  goHome(now = false): void {
    this.fly(this.home(), now);
  }

  /** Lean in on a spot, keeping the side it's being looked at from. `low` leaves room under
   * it for the card on a phone. */
  goTo(x: number, z: number, low: boolean, now = false): void {
    const side = this.camera.position.clone().sub(this.controls.target).setY(0).normalize();
    const look = new THREE.Vector3(x, low ? -1.6 : 1.6, z);
    if (!low) look.add(new THREE.Vector3(side.z, 0, -side.x).multiplyScalar(2.6));
    const eye = look.clone().addScaledVector(side, 17).add(new THREE.Vector3(0, low ? 21 : 17, 0));
    this.fly({ eye, look }, now);
  }

  private fly(to: { eye: THREE.Vector3; look: THREE.Vector3 }, now: boolean): void {
    if (now) {
      this.camera.position.copy(to.eye);
      this.controls.target.copy(to.look);
      this.controls.update();
      this.flight = null;
    } else this.flight = to;
  }

  draw(dt: number): void {
    if (this.quality.tooSlow(dt)) {
      if (!this.quality.look) this.look?.plain();
      this.resize();
      this.renderer.shadowMap.autoUpdate = this.quality.shadowsMove;
    }
    if (this.flight) {
      const k = 1 - Math.exp(-dt * 3.4);
      this.camera.position.lerp(this.flight.eye, k);
      this.controls.target.lerp(this.flight.look, k);
      if (this.camera.position.distanceTo(this.flight.eye) < 0.05) this.flight = null;
    }
    this.controls.update();
    // measured from the house, so stepping back for a phone doesn't bury it in haze
    const away = this.camera.position.length();
    this.haze.near = away + 14;
    this.haze.far = away + 62;
    this.roadHaze.near = away + 30;
    this.roadHaze.far = away + 110;
    if (!(this.view === "road" ? this.roadReady : this.houseReady)) return; // the last picture stays up
    // Without a chip the picture changes twice a second, so buttons still answer at once.
    this.rested += dt;
    if (this.chipless && this.rested < 0.5) return;
    this.rested = 0;
    const scene = this.view === "road" && this.road ? this.road.scene : this.scene;
    if (this.look) this.look.render(scene);
    else this.renderer.render(scene, this.camera);
  }

  /** Where a point in the scene is on the page, or null if it's behind the camera. */
  onPage(point: THREE.Vector3): { x: number; y: number } | null {
    const p = point.clone().project(this.camera);
    if (p.z > 1) return null;
    return { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
  }

  rayAt(x: number, y: number): THREE.Raycaster {
    const ray = new THREE.Raycaster();
    const at = new THREE.Vector2((x / this.canvas.clientWidth) * 2 - 1, 1 - (y / this.canvas.clientHeight) * 2);
    ray.setFromCamera(at, this.camera);
    return ray;
  }
}

/** Some machines draw 3D on the processor. It works, at a second or two a frame. */
function withoutChip(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}

function lighting(): THREE.Light[] {
  const moon = new THREE.DirectionalLight("#b9c9f0", 1.9);
  moon.position.set(22, 36, 26);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.06;
  moon.shadow.radius = 3;
  const lamp = (x: number, y: number, z: number, power: number, reach: number, colour = "#ff9d4a") => {
    const light = new THREE.PointLight(colour, power, reach, 1.7);
    light.position.set(x, y, z);
    return light;
  };
  return [
    new THREE.HemisphereLight("#6d7fa8", "#3b2c22", 0.9),
    moon,
    lamp(-6, 2.6, -7.3, 26, 10),
    lamp(0.5, 2.6, -7.3, 26, 10),
    lamp(7, 2.6, -7.3, 26, 10),
    lamp(-9.4, 2.6, 0.6, 30, 11),
    lamp(9.4, 2.6, 0.6, 30, 11),
    lamp(0, 5.4, 1.6, 34, 17, "#ffc27a"),
    lamp(-3.6, 3, 11.4, 22, 9),
    lamp(0, 10, -4, 26, 14),
    lamp(8.8, 5.4, 12.8, 20, 10, "#ffd9a0"),
    lamp(-19.5, 3.4, 12.6, 60, 16),
    lamp(32.5, 3.4, 12.6, 60, 16),
  ];
}
