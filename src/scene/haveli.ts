import * as THREE from "three";
import { archTrim, archWall, Kit, lathe, scaleUv } from "./kit.ts";
import { clump, leafPaints, tuft } from "./leaves.ts";
import { buildMohalla } from "./mohalla.ts";
import { wear } from "./surfaces.ts";
import * as paint from "./textures.ts";
import { seeded } from "./textures.ts";

export const STOREY = 4;
/** Courtyard (sehan) edges: the inner faces of the three wings, and the front wall. */
export const YARD = { left: -8, right: 8, back: -6, front: 9.6 } as const;
export const GATE = { x: -3.6, z: 9.6 } as const;

function materials() {
  const standard = (o: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ roughness: 0.92, ...o });
  const tiled = (t: THREE.Texture, u: number, v = u) => {
    t.repeat.set(u, v);
    return t;
  };
  const screen = (colour: string, repeat: number) =>
    standard({ map: tiled(paint.jali(colour), repeat), alphaTest: 0.45, side: THREE.DoubleSide });
  return {
    brick: wear(standard({
      map: tiled(paint.brick([14, 47, 42]), 0.5),
      bumpMap: tiled(paint.brick([0, 0, 0], true), 0.5),
      bumpScale: 1.4,
    }), "brick", 2.6),
    brickDark: wear(standard({ map: tiled(paint.brick([12, 42, 32]), 0.5) }), "brick", 2.6, 1, "#a89890"),
    lane: wear(standard({ map: tiled(paint.brick([18, 22, 33]), 0.5) }), "paving", 3.2),
    plaster: wear(standard({ map: tiled(paint.plaster(), 0.25) }), "plaster", 5, 1, "#ecd2a8"),
    trim: wear(standard({ color: "#e9d3a8" }), "plaster", 3, 1, "#f2dfbd"),
    floor: standard({ map: tiled(paint.floor(), 1 / 1.6), roughness: 0.55 }),
    terrace: wear(standard({ map: tiled(paint.brick([20, 34, 50]), 0.5) }), "terrace", 2.8),
    wood: standard({
      map: tiled(paint.carving(), 1.25),
      bumpMap: tiled(paint.carving(true), 1.25),
      bumpScale: 2.5,
      roughness: 0.6,
    }),
    beam: wear(standard({ color: "#4a2918", roughness: 0.7 }), "wood", 1.6, 1, "#6a3f28"),
    jali: screen("#5b3420", 2.4),
    stoneJali: screen("#d8b98a", 1.25),
    louvre: standard({ map: paint.louvre(), roughness: 0.75 }),
    fresco: standard({ map: paint.fresco() }),
    frieze: standard({ map: tiled(paint.frieze(), 1.8) }),
    hood: wear(standard({ color: "#f0e6d2", side: THREE.DoubleSide }), "plaster", 2, 0.8, "#fff4e0"),
    plaque: standard({ map: paint.plaque() }),
    glass: new THREE.MeshBasicMaterial({ map: paint.stainedGlass() }),
    glow: new THREE.MeshBasicMaterial({ color: "#ffb45e" }),
    glowSoft: new THREE.MeshBasicMaterial({ color: "#c9853f" }),
    dim: new THREE.MeshBasicMaterial({ color: "#9a6438" }),
    dark: new THREE.MeshBasicMaterial({ color: "#1d0f14" }),
    flame: new THREE.MeshBasicMaterial({ color: "#ffe29a" }),
    brass: standard({ color: "#d9a441", metalness: 0.65, roughness: 0.35 }),
    iron: standard({ color: "#3c4450", metalness: 0.5, roughness: 0.5 }),
    clay: standard({ color: "#b9633c" }),
    water: standard({ color: "#1d6470", emissive: "#0c3a44", emissiveIntensity: 0.5, roughness: 0.05, metalness: 0.2 }),
    tile: standard({ color: "#2f7f8f", roughness: 0.35 }),
    ...leafPaints(),
    pad: standard({ color: "#3d7a45" }),
    lawn: wear(standard({ color: "#3c6340" }), "grass", 4, 1, "#c9cfae"),
    earth: wear(standard({ color: "#6b4630" }), "earth", 3, 1, "#c9a78c"),
    bark: wear(standard({ color: "#5a4030" }), "wood", 0.6, 1.6, "#7d6350"),
    khes: standard({ map: tiled(paint.khes(), 1), side: THREE.DoubleSide }),
    rope: standard({ color: "#c9a873" }),
    red: standard({ color: "#b3262b", roughness: 0.35, metalness: 0.2 }),
    black: standard({ color: "#17151c", roughness: 0.6 }),
    chrome: standard({ color: "#c9ced6", metalness: 0.8, roughness: 0.25 }),
    kite: standard({ color: "#f2b632", side: THREE.DoubleSide }),
    kitePink: standard({ color: "#d9487d", side: THREE.DoubleSide }),
    bird: standard({ color: "#e8e6ea" }),
    rose: standard({ color: "#c22f4b", emissive: "#5a0f22", emissiveIntensity: 0.4 }),
    marigold: new THREE.MeshBasicMaterial({ color: "#f59a23" }),
  };
}

type Materials = ReturnType<typeof materials>;
/** Painted once, for the haveli and for the restaurants on the road. */
let shared: Materials | undefined;

export class Builder {
  readonly kit = new Kit();
  readonly m: Materials = (shared ??= materials());
  readonly random = seeded(47);

  /** Stepped plaster band with a row of small teeth: marks each floor on the outside. */
  cornice(length: number, y: number): void {
    const { kit, m } = this;
    kit.box(length, 0.16, 0.3, m.trim, 0, y, 0.1);
    kit.box(length, 0.12, 0.46, m.trim, 0, y + 0.14, 0.14);
    const teeth = Math.round(length / 0.42);
    for (let i = 0; i < teeth; i++) {
      kit.box(0.17, 0.17, 0.2, m.trim, -length / 2 + (length / teeth) * (i + 0.5), y - 0.16, 0.12);
    }
  }

  /** Sloping wooden eave (chajja) held up by brackets. */
  chajja(length: number, y: number, out = 1): void {
    const { kit, m } = this;
    kit.box(length, 0.09, out + 0.15, m.beam, 0, y, out / 2, 0.3);
    kit.box(length, 0.14, 0.07, m.wood, 0, y - out * 0.19, out);
    const n = Math.max(2, Math.round(length / 1.5));
    for (let i = 0; i <= n; i++) {
      const x = -length / 2 + 0.1 + ((length - 0.2) / n) * i;
      kit.box(0.09, 0.09, out * 0.95, m.beam, x, y - 0.42, out * 0.36, 0.75);
    }
  }

  /** Two-leaf wooden door under a coloured-glass fanlight. */
  door(w = 1.3, h = 2.1, lit = true): void {
    const { kit, m } = this;
    kit.box(w + 0.3, h + 0.1, 0.1, m.beam, 0, h / 2, 0);
    for (const side of [-1, 1]) {
      kit.box(w / 2 - 0.03, h - 0.08, 0.08, m.wood, (side * w) / 4, h / 2, 0.08);
      kit.add(new THREE.TorusGeometry(0.06, 0.018, 5, 10), m.brass, side * 0.11, h * 0.5, 0.15);
    }
    this.fanlight(w / 2 + 0.05, h + 0.06, lit);
  }

  fanlight(radius: number, y: number, lit = true): void {
    const { kit, m } = this;
    kit.add(new THREE.CircleGeometry(radius, 24, 0, Math.PI), lit ? m.glass : m.dark, 0, y, 0.09);
    const rim = new THREE.TorusGeometry(radius + 0.05, 0.07, 5, 20, Math.PI);
    kit.add(rim, m.trim, 0, y, 0.09);
    kit.box(radius * 2 + 0.25, 0.08, 0.14, m.beam, 0, y, 0.08);
  }

  /** Window with louvred shutters standing open. */
  window(lit: boolean, open = 1.15): void {
    const { kit, m } = this;
    const w = 1.05;
    const h = 1.5;
    kit.box(w + 0.24, h + 0.2, 0.08, m.beam, 0, h / 2, 0);
    kit.box(w, h, 0.05, lit ? m.glow : m.dark, 0, h / 2, 0.04);
    for (let i = -1; i <= 1; i++) kit.box(0.035, h, 0.04, m.iron, i * 0.27, h / 2, 0.08);
    kit.box(w, 0.04, 0.04, m.iron, 0, h / 2, 0.08);
    for (const side of [-1, 1]) {
      kit.at((side * w) / 2, h / 2, 0.08, side * open, () => {
        kit.add(new THREE.BoxGeometry(w / 2, h, 0.05), m.louvre, (-side * w) / 4, 0, 0);
      });
    }
    kit.box(w + 0.5, 0.1, 0.26, m.trim, 0, -0.1, 0.1);
    this.fanlight(w / 2 + 0.02, h + 0.1, lit);
  }

  /** Jharoka: the wooden balcony that leans out over the yard, arched on every side, under a
   * ribbed white hood. Modelled on the ones at the Haveli of Nau Nihal Singh in Lahore. */
  jharoka(scale = 1): void {
    const { kit, m } = this;
    const sides = 8;
    const turn = Math.PI / 8;
    const ring = (top: number, bottom: number, h: number, mat: THREE.Material, y: number, open = false) => {
      const g = new THREE.CylinderGeometry(top * scale, bottom * scale, h, sides, 1, open);
      kit.add(scaleUv(g, Math.round(top * scale * 6.2), h), mat, 0, y, 0, 0, turn);
    };
    const pendant = lathe([[0, -0.5], [0.09, -0.42], [0.05, -0.3], [0.2, -0.12], [0.24, 0]], 8);
    kit.add(pendant, m.beam, 0, -0.85, 0.25);
    ring(1.2, 0.22, 0.85, m.wood, -0.42);
    ring(1.33, 1.24, 0.13, m.beam, 0.05);
    ring(1.22, 1.22, 0.6, m.wood, 0.4, true);
    ring(1.33, 1.33, 0.1, m.beam, 0.74);
    ring(0.98, 0.98, 1.4, m.glow, 1.45, true);
    ring(1.28, 1.2, 0.14, m.wood, 2.2);
    const reach = 1.1 * scale; // from the middle to a side
    const wide = 2 * reach * Math.tan(Math.PI / sides);
    const post = lathe([[0.07, 0], [0.07, 0.15], [0.045, 0.22], [0.075, 0.55], [0.045, 1.05], [0.08, 1.2], [0.08, 1.4]], 6);
    for (let i = -2; i <= 2; i++) {
      kit.at(0, 0, 0, (i * Math.PI) / 4, () => {
        kit.add(archWall(wide, 1.38, wide * 0.78, 1.24, 0.06), m.beam, 0, 0.78, reach - 0.06);
        kit.box(wide * 0.8, 0.42, 0.02, m.jali, 0, 1, reach - 0.05);
        kit.box(wide * 0.8, 0.05, 0.05, m.beam, 0, 1.22, reach - 0.05);
        kit.box(0.035, 0.85, 0.03, m.beam, 0, 1.6, reach - 0.06);
      });
      kit.at(0, 0, 0, (i * Math.PI) / 4 + turn, () => kit.add(post, m.beam, 0, 0.78, 1.2 * scale));
    }
    kit.at(0, 2.26, 0, 0, () => this.hood(1.52 * scale));
  }

  /** The ribbed white half-dome over a balcony, with a lip that hangs down between the ribs. */
  private hood(r: number): void {
    const { kit, m } = this;
    const ribs = 20;
    const g = lathe([[0.9, 0.02], [1.02, -0.1], [1.03, -0.05], [0.95, 0.08], [0.9, 0.2], [0.8, 0.36], [0.62, 0.5], [0.38, 0.59], [0.14, 0.63], [0, 0.64]], ribs * 4);
    const at = g.getAttribute("position");
    for (let i = 0; i < at.count; i++) {
      const a = Math.atan2(at.getZ(i), at.getX(i));
      const bulge = Math.abs(Math.sin((a * ribs) / 2));
      const lip = at.getY(i) < 0 ? 0.07 * bulge : 0;
      const k = r * (0.93 + 0.07 * bulge);
      at.setXYZ(i, at.getX(i) * k, at.getY(i) - lip, at.getZ(i) * k);
    }
    g.computeVertexNormals();
    kit.add(scaleUv(g, 8, 1.5), m.hood);
    kit.add(lathe([[0.09, 0], [0.13, 0.05], [0.04, 0.12], [0.07, 0.19], [0, 0.34]], 8), m.hood, 0, 0.62, 0);
  }

  /** Long wooden gallery along the top floor, with turned posts and a pierced railing. */
  gallery(length: number, bays: number): void {
    const { kit, m } = this;
    const out = 1.25;
    kit.box(length, 0.16, out, m.beam, 0, 0.02, out / 2);
    const joists = Math.round(length / 0.7);
    for (let i = 0; i <= joists; i++) {
      kit.box(0.12, 0.16, out + 0.18, m.beam, -length / 2 + (length / joists) * i, -0.13, out / 2);
    }
    kit.box(length, 0.62, 0.03, m.jali, 0, 0.5, out - 0.05);
    kit.box(length, 0.09, 0.12, m.beam, 0, 0.85, out - 0.05);
    const post = lathe([[0.1, 0], [0.1, 0.8], [0.055, 0.95], [0.1, 1.5], [0.055, 2.1], [0.12, 2.3], [0.12, 2.75]], 8);
    const w = length / bays;
    for (let i = 0; i <= bays; i++) kit.add(post, m.beam, -length / 2 + w * i, 0.1, out - 0.05);
    for (let i = 0; i < bays; i++) {
      const x = -length / 2 + w * (i + 0.5);
      kit.add(archWall(w - 0.14, 0.95, w - 0.4, 0.72, 0.07), m.wood, x, 1.95, out - 0.09);
    }
    this.chajja(length + 0.5, 3.15, 1.75);
  }

  /** Open arcade on the ground floor with a verandah behind it. */
  arcade(length: number, bays: number, depth: number): void {
    const { kit, m } = this;
    const w = length / bays;
    for (let i = 0; i < bays; i++) {
      const x = -length / 2 + w * (i + 0.5);
      kit.add(archWall(w, STOREY - 0.3, w * 0.68, 3.05, 0.42), m.plaster, x, 0, -0.42);
      kit.add(archTrim(w * 0.68, 3.05, 0.13, 0.1), m.trim, x, 0, -0.02);
      for (const side of [-1, 1]) {
        kit.add(new THREE.CircleGeometry(0.17, 8), m.tile, x + side * w * 0.33, 3.2, 0.015);
      }
      // carved column between arches, on a square foot
      kit.at(x - w / 2, 0, 0.06, 0, () => this.pilaster());
      kit.at(x, 0, -depth + 0.22, 0, () => {
        if (i % 2) {
          this.door();
        } else {
          kit.add(new THREE.PlaneGeometry(0.95, 1.9), m.fresco, 0, 1.55, 0.02);
          kit.box(1.15, 0.08, 0.1, m.trim, 0, 2.56, 0.03);
          kit.box(1.15, 0.08, 0.1, m.trim, 0, 0.54, 0.03);
        }
      });
      this.hangingLamp(x, STOREY - 0.45, -depth * 0.5);
    }
    kit.at(length / 2, 0, 0.06, 0, () => this.pilaster());
    kit.box(length, 0.12, depth, m.floor, 0, 0.06, -depth / 2);
    kit.box(length, 0.14, 0.5, m.trim, 0, 0.05, 0.2);
  }

  private pilaster(): void {
    const { kit, m } = this;
    kit.box(0.5, 0.42, 0.4, m.trim, 0, 0.21, 0);
    kit.add(lathe([[0.2, 0.42], [0.21, 0.52], [0.13, 0.66], [0.17, 1.2], [0.13, 2.1], [0.22, 2.3], [0.24, 2.42]], 10), m.trim);
    kit.box(0.5, 1.25, 0.34, m.plaster, 0, 3.03, 0);
  }

  hangingLamp(x: number, y: number, z: number): void {
    const { kit, m } = this;
    kit.add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), m.iron, x, y - 0.1, z);
    kit.add(new THREE.OctahedronGeometry(0.17), m.flame, x, y - 0.48, z);
    kit.add(new THREE.ConeGeometry(0.17, 0.13, 6), m.brass, x, y - 0.3, z);
  }

  /** Brick parapet with a pierced band and a rounded coping. */
  parapet(length: number): void {
    const { kit, m } = this;
    kit.box(length, 0.26, 0.24, m.brick, 0, 0.13, 0);
    kit.box(length, 0.62, 0.05, m.stoneJali, 0, 0.56, 0);
    kit.box(length, 0.13, 0.32, m.trim, 0, 0.92, 0);
    const n = Math.max(1, Math.round(length / 2.4));
    for (let i = 0; i <= n; i++) {
      const x = -length / 2 + (length / n) * i;
      kit.box(0.34, 1.08, 0.34, m.brick, x, 0.54, 0);
      kit.box(0.42, 0.09, 0.42, m.trim, x, 1.1, 0);
      kit.add(lathe([[0.14, 0], [0.17, 0.08], [0.09, 0.2], [0, 0.34]], 8), m.trim, x, 1.14, 0);
    }
  }

  /** A solid block of rooms behind a facade: three outer walls and a flat roof. */
  rooms(length: number, floors: number, depth: number): void {
    const { kit, m } = this;
    const h = floors * STOREY;
    kit.box(length, h, 0.3, m.brick, 0, h / 2, -depth);
    for (const side of [-1, 1]) kit.box(0.3, h, depth, m.brick, side * (length / 2 - 0.15), h / 2, -depth / 2);
    for (let f = 1; f < floors; f++) kit.box(length, 0.25, depth, m.plaster, 0, f * STOREY - 0.12, -depth / 2);
    kit.box(length, 0.3, depth + 0.1, m.terrace, 0, h - 0.15, -depth / 2);
    kit.box(length - 0.6, STOREY - 0.25, 0.1, m.plaster, 0, STOREY / 2, -depth + 0.18);
  }

  backWing(): void {
    const { kit, m } = this;
    const length = 22;
    const depth = 4.4;
    kit.at(0, 0, YARD.back, 0, () => {
      this.rooms(length, 3, depth);
      this.arcade(length - 0.6, 7, 3);
      // first floor: brick, with jharokas between shuttered windows
      kit.at(0, STOREY, 0, 0, () => {
        kit.box(length, STOREY, 0.34, m.brick, 0, STOREY / 2, -0.2);
        this.cornice(length + 0.2, -0.05);
        for (const x of [-6.3, 0, 6.3]) kit.at(x, 0.8, 0.1, 0, () => this.jharoka(x ? 1 : 1.25));
        for (const x of [-9.4, -3.2, 3.2, 9.4]) kit.at(x, 0.95, 0, 0, () => this.window(x !== 9.4));
        for (const x of [-10.55, -8.05, -4.6, -1.9, 1.9, 4.6, 8.05, 10.55]) this.painted(x, 0.35, 0.55, 2.75);
        this.painted(0, 3.25, length - 0.2, 0.5);
      });
      // top floor: the gallery, with doors opening on to it
      kit.at(0, STOREY * 2, 0, 0, () => {
        kit.box(length, STOREY, 0.34, m.plaster, 0, STOREY / 2, -0.2);
        this.cornice(length + 0.2, -0.3);
        for (let i = 0; i < 7; i++) {
          kit.at(-9 + i * 3, 0.15, 0, 0, () => (i % 2 ? this.window(i !== 5, 1.3) : this.door(1.1, 1.8, i !== 0)));
        }
        this.gallery(length, 9);
      });
      kit.at(0, STOREY * 3, 0, 0, () => {
        this.cornice(length + 0.2, 0.02);
        kit.at(0, 0.1, 0.02, 0, () => this.parapet(length));
        for (const side of [-1, 1]) kit.at((side * length) / 2, 0.1, -depth / 2, Math.PI / 2, () => this.parapet(depth));
        this.pigeonLoft(-8.6, -2.4);
        this.lookout(8.6, -2.5);
      });
    });
  }

  /** Wall painting in a plaster frame. Old Lahore fronts are covered in it. `y` is its foot. */
  private painted(x: number, y: number, w: number, h: number): void {
    const { kit, m } = this;
    kit.box(w, h, 0.03, m.frieze, x, y + h / 2, -0.02);
    for (const side of [-1, 1]) {
      kit.box(0.07, h + 0.14, 0.08, m.trim, x + (side * (w + 0.07)) / 2, y + h / 2, -0.01);
      kit.box(w + 0.14, 0.07, 0.08, m.trim, x, y + h / 2 + (side * (h + 0.07)) / 2, -0.01);
    }
  }

  /** The white tower on the roof, walled with pierced screens so the family could look out unseen. */
  private lookout(x: number, z: number): void {
    const { kit, m } = this;
    const w = 3.4;
    const d = 2.8;
    const h = 4.4;
    kit.at(x, 0, z, 0, () => {
      kit.box(w, h, d, m.hood, 0, h / 2, 0);
      const screen = (px: number, y: number) => {
        kit.box(0.6, 1.15, 0.02, m.glowSoft, px, y + 0.58, 0.01);
        kit.box(0.6, 1.15, 0.02, m.jali, px, y + 0.58, 0.05);
        kit.add(archTrim(0.6, 1.2, 0.09, 0.09), m.hood, px, y, 0);
      };
      const face = (length: number, door: boolean) => {
        const n = Math.floor(length / 0.85);
        for (const y of [0.35, 1.75]) {
          for (let i = 0; i < n; i++) {
            const px = (i - (n - 1) / 2) * 0.85;
            if (!(door && y < 1 && Math.abs(px) < 0.9)) screen(px, y);
          }
          kit.box(length, 0.09, 0.14, m.trim, 0, y + 1.3, 0.02);
        }
        kit.at(0, 0, 0.04, 0, () => this.painted(0, 3.3, length - 0.3, 0.55));
        if (door) kit.at(0, 0, 0.02, 0, () => this.door(1, 1.25, false));
      };
      kit.at(0, 0, d / 2, 0, () => face(w, true));
      for (const s of [-1, 1]) kit.at((s * w) / 2, 0, 0, (s * Math.PI) / 2, () => face(d, false));
      kit.box(w + 1.1, 0.1, d + 1.1, m.beam, 0, h + 0.03, 0);
      kit.box(w + 0.5, 0.16, d + 0.5, m.trim, 0, h - 0.1, 0);
      kit.at(0, h + 0.05, 0, Math.PI / 8, () => {
        kit.add(scaleUv(new THREE.CylinderGeometry(1, 1.05, 0.8, 8), 6, 0.8), m.frieze, 0, 0.4, 0);
        kit.add(new THREE.CylinderGeometry(1.25, 1.1, 0.14, 8), m.hood, 0, 0.87, 0);
      });
      kit.at(0, h + 1, 0, 0, () => this.hood(1.1));
    });
  }

  /** The small stair room every flat roof has. */
  mumti(x: number, z: number): void {
    const { kit, m } = this;
    kit.at(x, 0, z, 0, () => {
      kit.box(3, 2.7, 2.4, m.brick, 0, 1.35, 0);
      kit.box(3.3, 0.18, 2.7, m.trim, 0, 2.75, 0);
      kit.at(0, 0, 1.22, 0, () => this.door(1, 1.7));
      // roof water tank
      kit.add(new THREE.CylinderGeometry(0.6, 0.6, 1, 14), m.tile, 0.5, 3.35, -0.2);
      kit.add(new THREE.CylinderGeometry(0.2, 0.55, 0.22, 14), m.tile, 0.5, 3.95, -0.2);
    });
  }

  /** Bamboo perch and boxes for the roof's pigeons. */
  pigeonLoft(x: number, z: number): void {
    const { kit, m } = this;
    kit.at(x, 0, z, 0, () => {
      kit.box(2.4, 1.3, 1, m.beam, 0, 0.95, 0);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) kit.box(0.42, 0.42, 0.04, m.dark, -0.87 + i * 0.58, 0.65 + j * 0.6, 0.51);
      const pole = new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6);
      kit.add(pole, m.rope, 1.6, 2.1, 0);
      for (let i = -3; i <= 3; i++) {
        kit.box(2.6, 0.045, 0.045, m.rope, 1.6, 4.1, i * 0.42);
        kit.box(0.045, 0.045, 2.6, m.rope, 1.6 + i * 0.42, 4.14, 0);
      }
      for (const [bx, bz, turn] of [[0.6, 0.4, 0.5], [2.2, -0.6, 2.2], [1.7, 0.9, -1], [2.7, 0.5, 0]] as const) {
        this.pigeon(bx, 4.17, bz, turn);
      }
      this.pigeon(-0.6, 1.6, 0.2, 0.9);
      this.pigeon(0.3, 1.6, -0.1, -0.7);
    });
  }

  private pigeon(x: number, y: number, z: number, turn: number): void {
    const { kit, m } = this;
    kit.at(x, y, z, turn, () => {
      kit.add(new THREE.SphereGeometry(0.13, 8, 6).scale(1, 0.85, 1.5), m.bird, 0, 0.13, 0);
      kit.add(new THREE.SphereGeometry(0.075, 7, 6), m.bird, 0, 0.27, 0.16);
      kit.add(new THREE.ConeGeometry(0.025, 0.07, 5), m.marigold, 0, 0.26, 0.26, Math.PI / 2);
      kit.box(0.1, 0.03, 0.2, m.bird, 0, 0.12, -0.24);
    });
  }

  leftWing(): void {
    const { kit, m } = this;
    const length = 13;
    const depth = 3.6;
    kit.at(YARD.left, 0, 0.6, Math.PI / 2, () => {
      this.rooms(length, 2, depth);
      this.arcade(length - 0.4, 4, 2.6);
      kit.at(0, STOREY, 0, 0, () => {
        kit.box(length, STOREY, 0.34, m.brick, 0, STOREY / 2, -0.2);
        this.cornice(length + 0.1, -0.05);
        for (const x of [-4.4, 4.4]) kit.at(x, 0.95, 0.1, 0, () => this.jharoka(0.95));
        for (const x of [-1.5, 1.5]) kit.at(x, 0.95, 0, 0, () => this.window(x > 0));
        for (const x of [-2.55, 0, 2.55]) this.painted(x, 0.35, 0.55, 2.75);
        this.painted(0, 3.2, length - 0.2, 0.42);
        this.chajja(length + 0.3, 3.95, 0.8);
      });
      kit.at(0, STOREY * 2, 0, 0, () => {
        kit.at(0, 0.05, 0.02, 0, () => this.parapet(length));
        kit.at(0, 0.05, -depth, 0, () => this.parapet(length));
        kit.at(-length / 2, 0.05, -depth / 2, Math.PI / 2, () => this.parapet(depth));
        this.washing(1, -depth / 2);
      });
    });
  }

  washing(x: number, z: number): void {
    const { kit, m } = this;
    for (const side of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 6), m.rope, x + side * 2.4, 1.1, z);
    kit.box(4.8, 0.02, 0.02, m.rope, x, 2.1, z);
    const clothes: [number, number, number, THREE.Material][] = [
      [-1.7, 0.9, 1.1, m.khes], [-0.5, 0.75, 0.9, m.kitePink], [0.5, 0.8, 1.2, m.bird], [1.6, 0.9, 1, m.tile],
    ];
    for (const [cx, w, h, mat] of clothes) kit.box(w, h, 0.03, mat, x + cx, 2.1 - h / 2, z, 0.06);
  }

  /** One storey on the right, so the yard stays in view, with a roof people sleep on. */
  rightWing(): void {
    const { kit, m } = this;
    const length = 13;
    const depth = 3.6;
    kit.at(YARD.right, 0, 0.6, -Math.PI / 2, () => {
      this.rooms(length, 1, depth);
      this.arcade(length - 0.4, 4, 2.6);
      this.chajja(length + 0.3, STOREY - 0.1, 0.9);
      kit.at(0, STOREY, 0, 0, () => {
        kit.at(0, 0.05, 0.02, 0, () => this.parapet(length));
        kit.at(0, 0.05, -depth, 0, () => this.parapet(length));
        kit.at(length / 2, 0.05, -depth / 2, Math.PI / 2, () => this.parapet(depth));
        kit.at(2.6, 0, -1.8, 0.1, () => this.charpai());
        kit.at(-0.4, 0, -1.7, -0.08, () => this.charpai());
      });
      // outside wall: small high windows and pilasters, seen from the garden
      kit.at(0, 0, -depth - 0.15, Math.PI, () => {
        this.cornice(length, STOREY - 0.2);
        for (const x of [-4.6, -1.5, 1.5, 4.6]) kit.at(x, 1.2, 0, 0, () => this.window(x > 0, 0.5));
        for (const x of [-6.2, -3.05, 0, 3.05, 6.2]) kit.box(0.4, STOREY, 0.16, m.brickDark, x, STOREY / 2, 0.04);
      });
    });
  }

  /** Deorhi: the gatehouse, with painted panels, lamps in niches and a studded double door. */
  gate(): void {
    const { kit, m } = this;
    const w = 6.2;
    const h = 5.4;
    const opening = 2.9;
    kit.at(GATE.x, 0, GATE.z, 0, () => {
      kit.add(archWall(w, h, opening, 3.9, 0.5), m.brick, 0, 0, 0.4);
      kit.add(archWall(w, h, opening, 3.9, 0.4), m.brick, 0, 0, -1.6);
      for (const side of [-1, 1]) kit.box(1.5, h, 1.7, m.brickDark, side * (w / 2 - 0.75), h / 2, -0.4);
      kit.box(w, 0.3, 2.6, m.terrace, 0, h - 0.1, -0.3);
      // carved wooden surround, a deeper arch inside a wider one, on thin turned columns
      kit.add(archTrim(opening, 3.9, 0.2, 0.34), m.beam, 0, 0, 0.72);
      kit.add(archTrim(opening + 0.4, 4.12, 0.26, 0.2), m.wood, 0, 0, 0.88);
      kit.add(archTrim(opening + 0.92, 4.4, 0.07, 0.24), m.trim, 0, 0, 0.88);
      const column = lathe([[0.13, 0], [0.13, 0.3], [0.07, 0.4], [0.1, 0.7], [0.065, 1.9], [0.1, 2.3], [0.06, 2.4], [0.13, 2.62], [0.13, 2.75]], 8);
      for (const side of [-1, 1]) for (const x of [0.1, 0.34]) kit.add(column, m.beam, side * (opening / 2 + x), 0, 1.12);
      for (const side of [-1, 1]) {
        const x = side * (w / 2 - 0.68);
        kit.at(0, 0, 0.94, 0, () => [2.72, 3.66].forEach((y) => this.painted(x, y, 0.72, 0.78)));
        kit.add(archTrim(0.62, 1.25, 0.09, 0.1), m.trim, x, 1.05, 0.88);
        kit.box(0.6, 1.05, 0.02, m.dim, x, 1.58, 0.91);
        this.lamp(x, 1.08, 1);
        // thara: the raised seat either side of the door
        kit.box(1.35, 0.55, 0.95, m.terrace, x, 0.27, 1.4);
        kit.box(1.45, 0.09, 1.05, m.trim, x, 0.58, 1.4);
      }
      kit.add(new THREE.PlaneGeometry(1.8, 0.67), m.plaque, 0, 4.95, 1.0);
      kit.box(1.94, 0.8, 0.1, m.beam, 0, 4.95, 0.93);
      kit.at(0, h, 0.9, 0, () => this.cornice(w + 0.2, 0));
      kit.at(0, h + 0.15, 0.75, 0, () => this.parapet(w));
      for (const side of [-1, 1]) kit.at(side * (opening / 2 - 0.02), 0, 0.3, side * -1.15, () => this.gateLeaf(-side, opening / 2));
      kit.box(opening, 0.14, 2.8, m.lane, 0, 0.02, -0.3);
      this.hangingLamp(0, 3.7, -0.4);
      // marigold strings across the arch
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const y = 3.35 - 0.55 * Math.sin(Math.PI * ((t * 2) % 1));
        kit.add(new THREE.IcosahedronGeometry(0.085, 0), m.marigold, -opening / 2 + opening * t, y, 1);
      }
    });
    const wall = (from: number, to: number) => {
      const length = to - from;
      kit.at((from + to) / 2, 0, GATE.z + 0.4, 0, () => {
        kit.box(length, 1.9, 0.5, m.brick, 0, 0.95, 0);
        kit.box(length, 0.12, 0.66, m.trim, 0, 1.94, 0);
        for (let i = 0; i < Math.round(length / 1.5); i++) {
          const x = -length / 2 + 0.75 + i * (length / Math.round(length / 1.5));
          kit.add(archTrim(0.75, 1.4, 0.07, 0.07), m.trim, x, 0.2, 0.24);
          kit.box(0.75, 1.15, 0.02, m.brickDark, x, 0.78, 0.255);
        }
      });
    };
    wall(-11.6, GATE.x - w / 2);
    wall(GATE.x + w / 2, 11.6);
  }

  private gateLeaf(side: number, w: number): void {
    const { kit, m } = this;
    const h = 3;
    kit.at((side * w) / 2, 0, 0, 0, () => {
      kit.box(w, h, 0.14, m.wood, 0, h / 2, 0);
      for (const y of [0.35, 1.1, 1.85, 2.6]) {
        kit.box(w, 0.13, 0.2, m.beam, 0, y, 0);
        for (let i = 0; i < 5; i++) {
          for (const z of [-0.11, 0.11]) kit.add(new THREE.ConeGeometry(0.055, 0.11, 6), m.brass, -w / 2 + 0.15 + i * ((w - 0.3) / 4), y, z, z > 0 ? Math.PI / 2 : -Math.PI / 2);
        }
      }
      for (const z of [-0.14, 0.14]) kit.add(new THREE.TorusGeometry(0.13, 0.03, 6, 14), m.brass, side * (w / 2 - 0.25), 1.45, z);
    });
  }

  /** Clay oil lamp (diya). */
  lamp(x: number, y: number, z: number): void {
    const { kit, m } = this;
    kit.add(lathe([[0.03, 0], [0.13, 0.03], [0.15, 0.09]], 10), m.clay, x, y, z);
    kit.add(new THREE.SphereGeometry(0.055, 7, 6).scale(1, 1.9, 1), m.flame, x, y + 0.17, z);
  }

  /** Woven string bed with a khes and a bolster. */
  charpai(): void {
    const { kit, m } = this;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) kit.add(lathe([[0.05, 0], [0.08, 0.1], [0.05, 0.22], [0.09, 0.42], [0.06, 0.62]], 8), m.beam, sx * 1.05, 0, sz * 0.55);
      kit.add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), m.beam, sx * 1.05, 0.48, 0, Math.PI / 2);
    }
    for (const sz of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6), m.beam, 0, 0.48, sz * 0.55, 0, 0, Math.PI / 2);
    kit.box(2.05, 0.04, 1.06, m.rope, 0, 0.49, 0);
    kit.box(1.5, 0.05, 1.12, m.khes, 0.24, 0.53, 0);
    kit.add(new THREE.CapsuleGeometry(0.15, 0.6, 4, 10), m.kitePink, -0.78, 0.68, 0, Math.PI / 2);
  }

  /** Water pots on their wooden stand, a cup turned over on one. */
  private matkas(): void {
    const { kit, m } = this;
    const pot = lathe([[0, 0], [0.2, 0.04], [0.33, 0.22], [0.31, 0.42], [0.15, 0.55], [0.13, 0.62], [0.19, 0.67]], 14);
    kit.box(2.1, 0.08, 0.6, m.beam, 0, 0.55, 0);
    for (const x of [-0.95, 0.95]) for (const z of [-0.22, 0.22]) kit.box(0.08, 0.55, 0.08, m.beam, x, 0.27, z);
    for (const x of [-0.68, 0, 0.68]) kit.add(pot, m.clay, x, 0.58, 0);
    kit.add(lathe([[0.1, 0], [0.12, 0.14], [0.07, 0.16], [0, 0.16]], 10), m.brass, 0, 1.24, 0);
  }

  /** Hand pump (nalka) on its drain. */
  private handPump(): void {
    const { kit, m } = this;
    kit.box(1.5, 0.12, 1.5, m.terrace, 0, 0.1, 0.25);
    kit.add(new THREE.CylinderGeometry(0.1, 0.13, 1.25, 10), m.iron, 0, 0.75, 0);
    kit.add(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 10), m.iron, 0, 1.45, 0);
    kit.add(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 8), m.iron, 0, 1.2, 0.26, Math.PI / 2 + 0.25);
    kit.box(0.05, 0.06, 1.3, m.iron, 0, 1.62, -0.42, -0.42);
    kit.add(lathe([[0.17, 0], [0.25, 0.34], [0.27, 0.34]], 12), m.chrome, 0, 0.17, 0.55);
  }

  hookah(): void {
    const { kit, m } = this;
    kit.add(lathe([[0, 0], [0.24, 0.02], [0.27, 0.2], [0.1, 0.36], [0.05, 0.42], [0.05, 0.95], [0.03, 0.97], [0.12, 1.08], [0.14, 1.18]], 12), m.brass);
    kit.add(new THREE.SphereGeometry(0.07, 7, 6), m.marigold, 0, 1.2, 0);
    kit.add(new THREE.CylinderGeometry(0.022, 0.022, 1, 5), m.rope, 0.4, 0.72, 0, 0, 0, -1.05);
  }

  plant(x: number, z: number, k = 1, flowers = true): void {
    const { kit, m, random } = this;
    kit.add(lathe([[0, 0], [0.22 * k, 0], [0.31 * k, 0.4 * k], [0.35 * k, 0.4 * k], [0.35 * k, 0.48 * k]], 12), m.clay, x, 0.08, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + random();
      const r = 0.17 * k;
      const y = 0.72 * k + random() * 0.35 * k;
      kit.add(clump(0.3 * k, i + 1, 12), i % 2 ? m.leaf : m.leafDark, x + Math.cos(a) * r, y, z + Math.sin(a) * r, random(), random());
      if (flowers) kit.add(new THREE.IcosahedronGeometry(0.075 * k, 0), m.rose, x + Math.cos(a) * r * 1.7, y + 0.16 * k, z + Math.sin(a) * r * 1.7);
    }
  }

  courtyard(): void {
    const { kit, m } = this;
    kit.box(16, 0.1, 15.6, m.floor, 0, 0, 1.8);
    // hauz: a shallow star-shaped pool lined with blue tile
    kit.at(0.4, 0, 1.4, 0, () => {
      for (const turn of [0, Math.PI / 4]) {
        kit.box(3, 0.34, 3, m.trim, 0, 0.17, 0, 0, turn);
        kit.box(2.66, 0.36, 2.66, m.tile, 0, 0.17, 0, 0, turn);
        kit.box(2.5, 0.02, 2.5, m.water, 0, 0.365 + turn * 0.003, 0, 0, turn);
      }
      kit.add(lathe([[0.3, 0], [0.12, 0.25], [0.1, 0.8], [0.5, 1], [0.55, 1.08], [0.1, 1.02], [0.05, 1.3], [0, 1.4]], 12), m.trim, 0, 0.3, 0);
      for (const [x, z] of [[0.8, 0.5], [-0.7, -0.7], [-0.9, 0.6]] as const) {
        kit.add(new THREE.CircleGeometry(0.2, 9), m.pad, x, 0.39, z, -Math.PI / 2);
        kit.add(new THREE.ConeGeometry(0.1, 0.14, 7), m.rose, x, 0.46, z);
      }
    });
    kit.at(5.5, 0.05, -2.6, 1.35, () => this.charpai());
    kit.at(4.1, 0.05, -2.2, 0.6, () => this.hookah());
    kit.at(-6.4, 0.05, 3.6, 2.2, () => this.handPump());
    kit.at(-7, 0.05, -4.9, 0.6, () => this.matkas());
    for (const [x, z, k] of [[7.1, -5, 1.25], [7.2, 1.4, 1], [7.1, 4.6, 1.1], [-7.2, -1.2, 1], [-7.1, 7.6, 1.2], [1.4, 8.7, 1], [3, 8.8, 1.15], [7, 8.7, 1.1], [-2.2, -5.3, 1], [2.4, -5.3, 1]] as const) this.plant(x, z, k);
  }

  /** Small bagh beside the house: beds, a neem, a well and room for digging. */
  garden(): void {
    const { kit, m, random } = this;
    const x0 = 17.6;
    kit.box(9.6, 0.5, 15.5, m.lawn, x0, -0.2, 1.8);
    for (const [x, z, w, d] of [[x0, 9.4, 10, 0.4], [x0, -5.8, 10, 0.4], [x0 + 4.8, 1.8, 0.4, 15.6]] as const) {
      kit.box(w, 1, d, m.brick, x, 0.45, z);
      kit.box(w + 0.1, 0.1, d + 0.14, m.trim, x, 0.98, z);
    }
    // grass, a worn path to the well, and a vegetable bed
    kit.box(1.3, 0.04, 13.6, m.earth, x0 + 0.6, 0.05, 1.8, 0, 0.06);
    const blade = tuft(0.42);
    for (let i = 0; i < 520; i++) {
      const x = x0 - 4.4 + random() * 8.8;
      const z = -5.2 + random() * 14;
      if (Math.abs(x - x0 - 0.6) < 0.8) continue;
      kit.add(blade, m.grass, x, 0.03, z, 0, random() * 6, 0);
    }
    // neem
    kit.at(x0 + 2.6, 0, -2.6, 0, () => {
      kit.add(lathe([[0.62, 0], [0.4, 0.5], [0.32, 2.4], [0.24, 3.8]], 12), m.bark);
      kit.add(new THREE.CylinderGeometry(0.1, 0.2, 2, 6), m.bark, 0.7, 3.9, 0.2, 0, 0, -0.8);
      kit.add(new THREE.CylinderGeometry(0.1, 0.2, 2, 6), m.bark, -0.6, 4, -0.2, 0.2, 0, 0.8);
      for (let i = 0; i < 26; i++) {
        const a = random() * Math.PI * 2;
        const r = Math.sqrt(random()) * 2.1;
        const size = 0.55 + random() * 0.6;
        kit.add(clump(size * 1.25, i + 40, 30), i % 3 ? m.leaf : m.leafDark, Math.cos(a) * r, 5.1 + random() * 1.7 - r * 0.3, Math.sin(a) * r, random() * 3, random() * 3);
      }
      // swing
      for (const z of [-0.35, 0.35]) kit.box(0.03, 2.7, 0.03, m.rope, -1.4, 2.6, z);
      kit.box(0.35, 0.06, 0.95, m.beam, -1.4, 1.25, 0);
    });
    // well
    kit.at(x0 + 2.7, 0, 6.6, 0, () => {
      kit.add(new THREE.CylinderGeometry(0.95, 1, 0.85, 16, 1, true), m.brick, 0, 0.42, 0);
      kit.add(new THREE.TorusGeometry(0.95, 0.12, 6, 18), m.trim, 0, 0.86, 0, Math.PI / 2);
      kit.add(new THREE.CircleGeometry(0.9, 16), m.dark, 0, 0.7, 0, -Math.PI / 2);
      for (const s of [-1, 1]) kit.box(0.12, 1.7, 0.12, m.beam, s * 1, 1.5, 0);
      kit.add(new THREE.CylinderGeometry(0.1, 0.1, 2.1, 8), m.beam, 0, 2.25, 0, 0, 0, Math.PI / 2);
      kit.add(lathe([[0.13, 0], [0.17, 0.28]], 9), m.chrome, 0, 1.1, 0);
      kit.box(0.02, 0.95, 0.02, m.rope, 0, 1.8, 0);
    });
    for (let i = 0; i < 9; i++) {
      kit.at(0, 0.04, 0, 0, () => this.plantBed(x0 - 4 + i, 8.6));
      if (i < 5) this.plantBed(x0 - 4 + i, -5);
    }
  }

  private plantBed(x: number, z: number): void {
    const { kit, m, random } = this;
    kit.add(clump(0.5, Math.round(x * 10 + z) + 500, 18), random() > 0.5 ? m.leaf : m.leafDark, x, 0.35, z, random(), random());
    for (let i = 0; i < 4; i++) {
      const a = random() * 6.28;
      kit.add(new THREE.IcosahedronGeometry(0.09, 0), random() > 0.3 ? m.rose : m.marigold, x + Math.cos(a) * 0.32, 0.62, z + Math.sin(a) * 0.32);
    }
  }

  /** The gali outside: brick lane, drain, a pole with too many wires, a parked Honda 70. */
  lane(): void {
    const { kit, m } = this;
    kit.box(34.6, 0.3, 4.6, m.lane, 5.7, -0.17, 12.3);
    kit.box(34.6, 0.06, 0.34, m.black, 5.7, -0.01, 14.2);
    kit.at(8.8, 0, 11.7, 0, () => {
      kit.add(new THREE.CylinderGeometry(0.09, 0.13, 7.2, 8), m.iron, 0, 3.6, 0);
      kit.box(1.8, 0.09, 0.09, m.iron, 0, 6.7, 0);
      for (const x of [-0.8, -0.3, 0.3, 0.8]) kit.add(new THREE.CylinderGeometry(0.05, 0.07, 0.18, 7), m.bird, x, 6.84, 0);
      kit.box(0.5, 0.75, 0.32, m.iron, 0.1, 4.3, 0.2);
      kit.box(0.06, 0.06, 1.1, m.iron, 0, 5.9, 0.5);
      kit.add(new THREE.ConeGeometry(0.28, 0.24, 10, 1, true), m.iron, 0, 5.85, 1.05);
      kit.add(new THREE.SphereGeometry(0.13, 9, 7), m.flame, 0, 5.75, 1.05);
    });
    const wire = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y -= sag;
      kit.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 14, 0.022, 4), m.black);
    };
    for (let i = 0; i < 4; i++) {
      const top = new THREE.Vector3(8.1 + i * 0.5, 6.9, 11.7);
      wire(top, new THREE.Vector3(GATE.x + 2.6, 6.3 - i * 0.1, 10.4), 1 + i * 0.35);
      wire(top, new THREE.Vector3(23, 6.6 + i * 0.12, 11.9), 0.9 + i * 0.3);
    }
    kit.at(3.2, 0, 11.9, -0.35, () => this.motorbike());
    // a cut kite caught on the wires
    kit.at(4.6, 5.55, 11.1, 0.4, () => {
      kit.box(0.72, 0.72, 0.015, m.kite, 0, 0, 0, 0, 0, Math.PI / 4);
      kit.box(0.36, 0.36, 0.02, m.kitePink, 0, -0.08, 0.005, 0, 0, Math.PI / 4);
      for (let i = 0; i < 5; i++) kit.box(0.12, 0.1, 0.01, i % 2 ? m.kite : m.kitePink, 0.05 * i, -0.68 - i * 0.16, 0, 0, 0, i * 0.4);
    });
  }

  motorbike(): void {
    const { kit, m } = this;
    for (const x of [-0.75, 0.75]) {
      kit.add(new THREE.TorusGeometry(0.36, 0.06, 7, 20), m.black, x, 0.42, 0);
      kit.add(new THREE.TorusGeometry(0.29, 0.02, 5, 18), m.chrome, x, 0.42, 0);
      for (let i = 0; i < 4; i++) kit.box(0.6, 0.012, 0.012, m.chrome, x, 0.42, 0, 0, 0, (i * Math.PI) / 4);
    }
    kit.add(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), m.red, 0.2, 0.95, 0, 0, 0, Math.PI / 2 - 0.1);
    kit.box(0.85, 0.12, 0.28, m.black, -0.45, 0.93, 0);
    kit.box(0.34, 0.3, 0.09, m.red, -0.35, 0.72, 0.13);
    kit.box(0.34, 0.3, 0.09, m.red, -0.35, 0.72, -0.13);
    kit.box(0.42, 0.34, 0.26, m.chrome, 0.05, 0.52, 0);
    kit.box(0.05, 0.85, 0.05, m.chrome, 0.64, 0.8, 0.09, 0, 0, 0.3);
    kit.box(0.05, 0.85, 0.05, m.chrome, 0.64, 0.8, -0.09, 0, 0, 0.3);
    kit.box(0.05, 0.05, 0.72, m.chrome, 0.46, 1.25, 0);
    kit.add(new THREE.CylinderGeometry(0.13, 0.13, 0.13, 12), m.chrome, 0.62, 1.12, 0, 0, 0, Math.PI / 2);
    kit.add(new THREE.CircleGeometry(0.11, 12), m.flame, 0.69, 1.12, 0, 0, Math.PI / 2);
    kit.add(new THREE.CylinderGeometry(0.045, 0.06, 1, 8), m.chrome, -0.45, 0.35, 0.2, 0, 0, Math.PI / 2 - 0.08);
    kit.box(0.4, 0.04, 0.16, m.red, 0.75, 0.82, 0);
    kit.box(0.45, 0.04, 0.16, m.red, -0.8, 0.84, 0, 0, 0, 0.2);
    kit.box(0.04, 0.42, 0.04, m.iron, -0.05, 0.2, 0.2, 0.4);
  }

  /** Strings of bulbs over the yard, as at a wedding. */
  lights(): void {
    const { kit, m } = this;
    const bulb = new THREE.SphereGeometry(0.075, 6, 5);
    const string = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y -= sag * 2;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      kit.add(new THREE.TubeGeometry(curve, 16, 0.014, 4), m.black);
      for (const p of curve.getPoints(n)) kit.add(bulb, m.flame, p.x, p.y - 0.09, p.z);
    };
    for (const z of [-3.5, 1, 5.5]) string(new THREE.Vector3(-8, 7.6, z), new THREE.Vector3(8, 5, z), 1.1, 22);
    // along the back parapet
    for (let i = 0; i < 9; i++) {
      const w = 22 / 9;
      string(new THREE.Vector3(-11 + i * w, 13, -5.6), new THREE.Vector3(-11 + (i + 1) * w, 13, -5.6), 0.28, 7);
    }
  }

}

export function buildHaveli(): THREE.Group {
  const b = new Builder();
  b.courtyard();
  b.backWing();
  b.leftWing();
  b.rightWing();
  b.gate();
  b.garden();
  b.lane();
  b.lights();
  buildMohalla(b);
  return b.kit.finish();
}
