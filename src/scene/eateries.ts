import * as THREE from "three";
import { FINDS, type FindId } from "../finds.ts";
import { Builder, STOREY } from "./haveli.ts";
import { lathe } from "./kit.ts";
import { clump } from "./leaves.ts";
import { wear } from "./surfaces.ts";
import { sign, stripes } from "./textures.ts";

const EATERIES = ["haveli", "waris", "savour"] as const satisfies readonly FindId[];
export type EateryId = (typeof EATERIES)[number];
export const isEatery = (id: FindId): id is EateryId => (EATERIES as readonly string[]).includes(id);

/** Built at the size of the haveli, then shrunk to fit beside the road. */
const SHRINK = 0.4;

function paints() {
  const flat = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more });
  const lit = (color: string) => new THREE.MeshBasicMaterial({ color });
  const cloth = (a: string, b: string) => new THREE.MeshStandardMaterial({ map: stripes(a, b), side: THREE.DoubleSide, roughness: 0.95 });
  return {
    old: wear(flat("#c99a72"), "plaster", 4, 1.3, "#d8a884"),
    pale: wear(flat("#e8e2d6"), "plaster", 5, 0.8, "#fff4e4"),
    panel: flat("#1f6b45", { roughness: 0.35, metalness: 0.25 }),
    grey: flat("#5b6068", { roughness: 0.4, metalness: 0.4 }),
    steel: flat("#c2c6cc", { metalness: 0.85, roughness: 0.3 }),
    copper: flat("#c47a45", { metalness: 0.8, roughness: 0.32 }),
    glass: new THREE.MeshStandardMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3, depthWrite: false }),
    room: lit("#a8713f"),
    roomBright: lit("#c9a874"),
    roomFloor: lit("#6a4a34"),
    tube: lit("#fff6dc"),
    coals: lit("#ff7a24"),
    red: cloth("#a3262b", "#f1e4c8"),
    table: flat("#7a4a2a", { roughness: 0.5 }),
    cloth: flat("#a3262b"),
    white: flat("#f4efe4", { roughness: 0.5 }),
    rice: flat("#e8c56a"),
    curry: flat("#8a3414", { roughness: 0.25 }),
    naan: flat("#d8a968"),
    seat: flat("#b3262b", { roughness: 0.55 }),
  };
}
let shared: ReturnType<typeof paints> | undefined;

class Eatery {
  readonly b = new Builder();
  private readonly p = (shared ??= paints());

  private board(text: string, ground: string, ink: string, w: number, y: number, z: number): void {
    const { kit, m } = this.b;
    kit.box(w + 0.3, w * 0.25 + 0.3, 0.16, m.black, 0, y, z);
    kit.add(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: sign(text, ground, ink) }), 0, y, z + 0.09);
  }

  /** Table laid for a meal, with a chair on each side. */
  private table(x: number, z: number, turn = 0, clothOn = true): void {
    const { kit } = this.b;
    const { p } = this;
    kit.at(x, 0, z, turn, () => {
      kit.box(1.5, 0.07, 1, clothOn ? p.cloth : p.table, 0, 0.86, 0);
      if (clothOn) for (const s of [-1, 1]) kit.box(1.5, 0.24, 0.02, p.cloth, 0, 0.76, s * 0.5);
      for (const dx of [-0.6, 0.6]) for (const dz of [-0.36, 0.36]) kit.box(0.07, 0.84, 0.07, p.table, dx, 0.42, dz);
      // a karahi, naan and plates
      kit.add(lathe([[0, 0], [0.13, 0], [0.24, 0.12], [0.22, 0.12], [0.12, 0.03]], 14), this.b.m.black, 0, 0.9, 0);
      kit.add(new THREE.CircleGeometry(0.2, 14), p.curry, 0, 0.99, 0, -Math.PI / 2);
      for (const s of [-1, 1]) {
        kit.add(new THREE.CylinderGeometry(0.17, 0.12, 0.03, 14), p.white, s * 0.48, 0.91, 0.1);
        kit.add(new THREE.CylinderGeometry(0.15, 0.15, 0.025, 10), p.naan, s * 0.46, 0.94, 0.1);
        kit.add(new THREE.CylinderGeometry(0.04, 0.035, 0.14, 8), p.steel, s * 0.34, 0.96, -0.28);
        kit.at(0, 0, s * 0.95, s > 0 ? Math.PI : 0, () => this.chair());
      }
    });
  }

  private chair(): void {
    const { kit } = this.b;
    const { p } = this;
    kit.box(0.5, 0.07, 0.48, p.seat, 0, 0.5, 0);
    for (const dx of [-0.21, 0.21]) {
      kit.box(0.05, 1.1, 0.05, p.table, dx, 0.55, -0.22);
      kit.box(0.05, 0.5, 0.05, p.table, dx, 0.25, 0.2);
    }
    for (const y of [0.78, 0.98]) kit.box(0.44, 0.1, 0.03, p.table, 0, y, -0.22);
  }

  /** The big round pot, over a brick hearth. */
  private deg(x: number, z: number, size: number, metal: THREE.Material, inside: THREE.Material): void {
    const { kit, m } = this.b;
    const { p } = this;
    kit.at(x, 0, z, 0, () => {
      kit.box(size * 2.3, 0.62, size * 2.1, m.brickDark, 0, 0.31, 0);
      kit.box(size * 1.1, 0.3, 0.04, p.coals, 0, 0.26, size * 1.06);
      const side = lathe([[0, 0], [0.6, 0.04], [0.92, 0.3], [1, 0.62], [0.82, 0.94], [0.66, 1.04], [0.74, 1.14], [0.7, 1.16], [0.6, 1.06], [0.62, 1]], 24).scale(size, size, size);
      kit.add(side, metal, 0, 0.62, 0);
      kit.add(new THREE.CircleGeometry(size * 0.66, 20), inside, 0, 0.62 + size * 1.02, 0, -Math.PI / 2);
      // ladle
      kit.add(new THREE.CylinderGeometry(0.025, 0.025, size * 1.5, 6), p.steel, size * 0.35, 0.62 + size * 1.5, 0, 0, 0, -0.5);
    });
  }

  private plant(x: number, z: number, seed: number): void {
    const { kit, m } = this.b;
    kit.add(lathe([[0, 0], [0.24, 0], [0.34, 0.5], [0.38, 0.5], [0.38, 0.6], [0, 0.6]], 14), m.clay, x, 0, z);
    kit.add(clump(0.5, seed, 22), m.leaf, x, 1.05, z);
  }

  private lights(length: number, y: number, z: number): void {
    const { kit, m } = this.b;
    const n = Math.round(length / 0.7);
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 4;
      const dip = Math.sin((t % 1) * Math.PI) * 0.4;
      kit.add(new THREE.SphereGeometry(0.07, 6, 5), m.flame, -length / 2 + (length / n) * i, y - dip, z);
    }
  }

  /** An old haveli on Food Street, with tables on the roof. */
  haveli(name: string): void {
    const { b } = this;
    const { kit, m } = b;
    const w = 11.4;
    const deep = 6.6;
    kit.box(w + 1.6, 0.3, deep + 6, m.lane, 0, -0.05, -deep / 2 + 3);
    b.rooms(w, 3, deep);
    b.arcade(w - 0.5, 3, 2.8);
    kit.at(0, STOREY, 0, 0, () => {
      kit.box(w, STOREY, 0.34, m.brick, 0, STOREY / 2, -0.2);
      b.cornice(w + 0.2, -0.05);
      kit.at(0, 0.95, 0.1, 0, () => b.jharoka(1.15));
      for (const x of [-3.9, 3.9]) kit.at(x, 0.95, 0.1, 0, () => b.jharoka(0.9));
      for (const x of [-2.05, 2.05]) kit.at(x, 0.95, 0, 0, () => b.window(true));
    });
    kit.at(0, STOREY * 2, 0, 0, () => {
      kit.box(w, STOREY, 0.34, m.plaster, 0, STOREY / 2, -0.2);
      b.cornice(w + 0.2, -0.3);
      for (const x of [-4.2, -1.4, 1.4, 4.2]) kit.at(x, 0.15, 0, 0, () => (Math.abs(x) < 2 ? b.door(1.1, 1.8) : b.window(true, 1.3)));
      b.gallery(w, 5);
    });
    kit.at(0, STOREY * 3, 0, 0, () => {
      b.cornice(w + 0.2, 0.02);
      kit.at(0, 0.1, 0.02, 0, () => b.parapet(w));
      for (const s of [-1, 1]) kit.at((s * w) / 2, 0.1, -deep / 2, Math.PI / 2, () => b.parapet(deep));
      kit.at(0, 0.05, 0, 0, () => {
        for (const x of [-3.7, -0.4, 2.9]) for (const z of [-1.9, -4.7]) this.table(x, z);
      });
      for (const x of [-w / 2, w / 2]) for (const z of [-0.1, -deep + 0.1]) kit.add(new THREE.CylinderGeometry(0.06, 0.07, 3.3, 8), m.beam, x, 1.7, z);
      for (const z of [-0.1, -deep / 2, -deep + 0.1]) this.lights(w, 3.3, z);
      this.board(name, "#5a1420", "#ffe2a0", 5.2, 2.1, 0.3);
    });
    for (const x of [-4.4, 4.4]) this.plant(x, 1, x > 0 ? 5 : 6);
    this.table(-2.6, 2.7, 0.2);
    this.table(2.7, 2.5, -0.15);
    kit.at(0, 3.5, 0.35, 0, () => b.hangingLamp(0, 0.4, 0));
  }

  /** A narrow shop in an old lane: the pots in front, benches on the street. */
  waris(name: string): void {
    const { b } = this;
    const { p } = this;
    const { kit, m } = b;
    const w = 9;
    const deep = 6;
    kit.box(w + 2, 0.3, deep + 6.4, m.lane, 0, -0.05, -deep / 2 + 3.2);
    this.shopRoom(w, deep, 3.7, p.old, p.room);
    // shelves of plates, and the counter
    for (const y of [1.6, 2.2]) {
      kit.box(w - 2, 0.07, 0.4, m.beam, 0, y, -deep + 0.6);
      for (let i = 0; i < 16; i++) kit.add(new THREE.CylinderGeometry(0.15, 0.12, 0.2, 10), i % 3 ? p.white : p.steel, -3.1 + i * 0.41, y + 0.14, -deep + 0.6);
    }
    this.deg(-2.7, 0.55, 0.95, p.copper, p.curry);
    this.deg(-0.2, 0.55, 0.95, p.copper, p.curry);
    kit.box(3, 1.1, 0.9, p.white, 2.9, 0.55, 0.4);
    kit.box(3.15, 0.08, 1.05, p.steel, 2.9, 1.14, 0.4);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4 - (i % 2); k++) kit.add(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 12), p.naan, 1.8 + i * 0.52, 1.2 + k * 0.05, 0.4);
    kit.box(w + 0.2, 0.09, 1.9, m.iron, 0, 3.85, 0.85, 0.22);
    kit.add(new THREE.PlaneGeometry(w + 0.2, 0.55), p.red, 0, 3.42, 1.78);
    this.board(name, "#8f1d22", "#fff0bd", 6.4, 4.95, 0.12);
    // rooms above, a bit worn
    kit.at(0, 6, 0, 0, () => {
      kit.box(w, 3.7, 0.34, p.old, 0, 1.85, -0.2);
      for (const s of [-1, 1]) kit.box(0.3, 3.7, deep, p.old, s * (w / 2 - 0.15), 1.85, -deep / 2);
      kit.box(w, 0.25, deep, m.terrace, 0, 3.6, -deep / 2);
      b.cornice(w + 0.1, 0);
      for (const x of [-2.9, 2.9]) kit.at(x, 0.9, 0, 0, () => b.window(x < 0));
      kit.at(0, 0.8, 0.1, 0, () => b.jharoka(0.85));
      kit.at(0, 3.7, 0, 0, () => b.parapet(w));
      kit.at(-2, 3.72, -3.4, 0, () => b.mumti(0, 0));
      this.cooler(1.45, 0.5);
    });
    kit.at(0, 0.1, 0, 0, () => {
      for (const [x, z] of [[-2.9, 3.6], [0.4, 3.9], [3.4, 3.5]] as const) this.table(x, z, 0, false);
    });
  }

  /** The outside half of an air conditioner. */
  private cooler(x: number, y: number): void {
    const { kit, m } = this.b;
    kit.box(1, 0.75, 0.45, this.p.white, x, y, 0.3);
    kit.add(new THREE.CircleGeometry(0.29, 18), m.black, x - 0.12, y, 0.53);
    for (const r of [0.12, 0.2, 0.28]) kit.add(new THREE.TorusGeometry(r, 0.012, 4, 18), this.p.steel, x - 0.12, y, 0.54);
  }

  /** Floor, back and sides of a lit room that is open to the street. */
  private shopRoom(w: number, deep: number, high: number, wall: THREE.Material, inside: THREE.Material): void {
    const { kit, m } = this.b;
    const { p } = this;
    kit.box(w - 0.6, 0.12, deep, p.roomFloor, 0, 0.12, -deep / 2);
    kit.add(new THREE.PlaneGeometry(w - 0.6, high), inside, 0, high / 2, -deep + 0.2);
    for (const s of [-1, 1]) {
      kit.box(0.3, 6, deep, wall, s * (w / 2 - 0.15), 3, -deep / 2);
      kit.add(new THREE.PlaneGeometry(deep, high), inside, s * (w / 2 - 0.32), high / 2, -deep / 2, 0, -s * Math.PI / 2);
      kit.box(0.55, high + 0.3, 0.5, wall, s * (w / 2 - 0.27), high / 2, 0);
    }
    kit.box(w, 6, 0.3, wall, 0, 3, -deep);
    kit.box(w, 6 - high, 0.4, wall, 0, high + (6 - high) / 2, -0.1);
    kit.box(w, 0.2, deep, m.terrace, 0, 5.95, -deep / 2);
    for (const z of [-1.2, -3.6]) {
      kit.box(2.2, 0.07, 0.1, p.tube, -w / 5, high - 0.15, z);
      kit.box(2.2, 0.07, 0.1, p.tube, w / 5, high - 0.15, z);
    }
  }

  /** A modern branch: glass front, green panels, tables inside. */
  savour(name: string): void {
    const { p } = this;
    const { kit, m } = this.b;
    const w = 12;
    const deep = 7;
    kit.box(w + 2, 0.3, deep + 5, this.b.m.lane, 0, -0.05, -deep / 2 + 2.5);
    this.shopRoom(w, deep, 4, p.pale, p.roomBright);
    kit.at(0, 0.15, 0, 0, () => {
      for (const x of [-3.9, -0.9, 2.1]) this.table(x, -1.7, 0, false);
      // counter with the pulao pots
      kit.box(7.5, 1.1, 0.8, p.panel, -0.6, 0.55, -4.9);
      kit.box(7.6, 0.07, 0.95, p.steel, -0.6, 1.13, -4.9);
      for (const x of [-3, -0.6, 1.8]) {
        kit.add(lathe([[0, 0], [0.5, 0.02], [0.62, 0.3], [0.5, 0.55], [0.56, 0.6]], 20), p.steel, x, 1.17, -4.9);
        kit.add(new THREE.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1), p.rice, x, 1.7, -4.9);
      }
      for (const x of [-3.2, -0.6, 2]) kit.box(2.2, 0.95, 0.05, p.tube, x, 3, -deep + 0.3);
    });
    kit.add(new THREE.PlaneGeometry(w - 1.1, 3.9), p.glass, 0, 2.1, 0.02);
    for (let i = 0; i <= 6; i++) kit.box(0.09, 3.95, 0.12, p.grey, -w / 2 + 0.55 + i * ((w - 1.1) / 6), 2.05, 0.05);
    for (const y of [0.2, 2.9, 4]) kit.box(w - 1.1, 0.09, 0.12, p.grey, 0, y, 0.05);
    for (const s of [-1, 1]) kit.box(0.05, 0.9, 0.07, p.steel, s * 0.12 + 0.02, 1.3, 0.16);
    // panels over the front, with the name on them
    for (let i = 0; i < 6; i++) kit.box(w / 6 - 0.05, 2.3, 0.24, p.panel, -w / 2 + (w / 6) * (i + 0.5), 5.35, 0.28);
    kit.box(w + 0.2, 0.14, 1.5, p.grey, 0, 4.13, 0.8);
    for (const x of [-4.5, -1.5, 1.5, 4.5]) kit.add(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 12), p.tube, x, 4.05, 0.9);
    this.board(name, "#b3262b", "#ffffff", 6.8, 5.35, 0.5);
    // the floor above
    kit.at(0, 6.5, 0, 0, () => {
      kit.box(w, 3.2, deep, p.pale, 0, 1.6, -deep / 2 - 0.1);
      for (const x of [-4.4, -1.47, 1.47, 4.4]) {
        kit.box(2.4, 1.7, 0.06, p.grey, x, 1.6, -0.08);
        for (const s of [-1, 1]) kit.box(1.08, 1.5, 0.05, m.glow, x + s * 0.57, 1.6, -0.04);
      }
      kit.box(w + 0.3, 0.3, deep + 0.4, p.grey, 0, 3.3, -deep / 2);
      this.cooler(-3, 0.35);
      this.cooler(3, 0.35);
      kit.at(3.6, 3.4, -4, 0, () => {
        kit.add(new THREE.CylinderGeometry(0.7, 0.7, 1.2, 18), m.tile, 0, 0.7, 0);
        kit.add(new THREE.CylinderGeometry(0.22, 0.66, 0.26, 18), m.tile, 0, 1.4, 0);
      });
    });
    for (const x of [-5, -3.4, 3.4, 5]) this.plant(x, 1.6, Math.round(x + 9));
  }
}

export function eatery(id: EateryId): THREE.Group {
  const one = new Eatery();
  one[id](FINDS.find((f) => f.id === id)?.urdu ?? "");
  const group = one.b.kit.finish();
  group.scale.setScalar(SHRINK);
  return group;
}
