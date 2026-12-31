import * as THREE from "three";
import type { Builder } from "./haveli.ts";
import { archTrim, archWall, lathe, scaleUv } from "./kit.ts";
import { wear } from "./surfaces.ts";
import * as paint from "./textures.ts";
import { seeded } from "./textures.ts";

const FLOOR = 3.5;
/** The main lane's shop fronts line up with the haveli's gate. */
const FRONT = 9.6;

type Level = "windows" | "jharoka" | "gallery" | "balcony" | "plain";
type Goods = "chai" | "paan" | "tandoor" | "kites" | "store" | "sweets";
type OnRoof = "stairs" | "tank" | "dish" | "beds" | "washing" | "pigeons" | "plants";

interface House {
  x: number;
  z: number;
  turn?: number;
  w: number;
  d: number;
  wall: THREE.Material;
  /** Ground floor first. Leave a hidden floor "plain". */
  levels: Level[];
  shops?: Goods[];
  roof?: OnRoof[];
}

function materials(b: Builder) {
  const tinted = (color: string) => wear(new THREE.MeshStandardMaterial({ color, map: b.m.plaster.map, roughness: 0.95 }), "plaster", 5);
  const flat = (color: string, more: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more });
  const sign = (text: string, ground: string, ink: string) => new THREE.MeshBasicMaterial({ map: paint.sign(text, ground, ink) });
  const cloth = (a: string, c: string) => new THREE.MeshStandardMaterial({ map: paint.stripes(a, c), side: THREE.DoubleSide, roughness: 0.95 });
  return {
    blue: tinted("#6f9fb0"),
    ochre: tinted("#d69a55"),
    green: tinted("#7fa288"),
    pink: tinted("#c98a80"),
    cream: tinted("#cdbfa6"),
    far: tinted("#7a6a72"),
    farWarm: tinted("#8a6656"),
    paving: wear(new THREE.MeshStandardMaterial({ map: b.m.lane.map, color: "#cbb8b0", roughness: 0.9 }), "paving", 3.6),
    marble: flat("#e6dfd2", { roughness: 0.5 }),
    sandstone: wear(flat("#b95c43"), "sandstone", 4, 1, "#b8573f"),
    steel: flat("#8b929c", { metalness: 0.5, roughness: 0.4 }),
    orange: flat("#ef8a22"),
    apple: flat("#c8322f"),
    guava: flat("#9dbb4a"),
    cabGreen: flat("#1f7a4d", { roughness: 0.35 }),
    cabYellow: flat("#eab42c", { roughness: 0.35 }),
    flagGreen: flat("#1c7a4a", { side: THREE.DoubleSide }),
    flagWhite: flat("#f2efe6", { side: THREE.DoubleSide }),
    truckArt: new THREE.MeshStandardMaterial({ map: paint.truckArt(), roughness: 0.5 }),
    bread: flat("#d8a968"),
    signs: {
      chai: sign("چائے سٹال", "#8f2f27", "#fbe7b0"),
      paan: sign("پان شاپ", "#1c6b48", "#fff3c9"),
      tandoor: sign("تندور", "#27456f", "#ffe08a"),
      kites: sign("پتنگ ہاؤس", "#a23a72", "#fff0bd"),
      store: sign("کریانہ سٹور", "#d9a02c", "#3a1710"),
      sweets: sign("مٹھائی", "#256c78", "#fff0bd"),
    } satisfies Record<Goods, THREE.Material>,
    awnings: {
      chai: cloth("#b5342b", "#f1e4c8"),
      paan: cloth("#1f7a4d", "#f1e4c8"),
      tandoor: cloth("#27568f", "#f1e4c8"),
      kites: cloth("#c23b7a", "#f2c84b"),
      store: cloth("#c9762b", "#f1e4c8"),
      sweets: cloth("#2b8b93", "#f1e4c8"),
    } satisfies Record<Goods, THREE.Material>,
  };
}

class Mohalla {
  private readonly b: Builder;
  private readonly own: ReturnType<typeof materials>;
  private readonly random = seeded(1947);

  constructor(b: Builder) {
    this.b = b;
    this.own = materials(b);
  }

  build(): void {
    this.paving();
    this.nextDoor();
    this.street();
    this.mosque(20.5, -33);
    this.rooftops();
  }

  private paving(): void {
    const { kit, m } = this.b;
    kit.add(scaleUv(new THREE.CircleGeometry(74, 48), 148, 148), m.earth, 5, -0.36, -4, -Math.PI / 2);
    kit.box(76, 0.3, 58, this.own.paving, 6, -0.21, 0);
    // open drains down the side lanes
    for (const x of [-14.4, 25.7]) kit.box(0.3, 0.04, 24, m.black, x, -0.05, -1.6);
  }

  /** The houses that share a lane with the haveli. */
  private nextDoor(): void {
    const { own, b } = this;
    const { brick, brickDark, plaster } = b.m;
    const houses: House[] = [
      // behind: the haveli hides their lower floors
      { x: -19.5, z: -13.8, w: 8.4, d: 8, wall: own.ochre, levels: ["plain", "plain", "windows", "jharoka"], roof: ["stairs", "dish"] },
      { x: -10.9, z: -13.8, w: 8, d: 8, wall: brickDark, levels: ["plain", "plain", "plain", "windows"], roof: ["washing", "tank"] },
      { x: -2.8, z: -14.2, w: 7.6, d: 8, wall: own.blue, levels: ["plain", "plain", "plain", "windows", "gallery"], roof: ["stairs", "tank"] },
      { x: 5.2, z: -13.8, w: 7.8, d: 8, wall: brick, levels: ["plain", "plain", "plain", "jharoka"], roof: ["beds", "dish"] },
      // behind the garden: seen from top to bottom
      { x: 13, z: -9.6, w: 7, d: 8, wall: own.green, levels: ["windows", "jharoka", "gallery"], roof: ["stairs", "plants"] },
      { x: 20.4, z: -9.2, w: 7.2, d: 8, wall: brick, levels: ["windows", "gallery"], roof: ["washing", "tank", "beds"] },
      // over the left lane
      { x: -15.2, z: 3.6, turn: Math.PI / 2, w: 11.4, d: 8, wall: own.pink, levels: ["plain", "windows", "jharoka"], roof: ["pigeons", "stairs"] },
      { x: -15.2, z: -7.4, turn: Math.PI / 2, w: 9.6, d: 8, wall: brick, levels: ["plain", "windows", "gallery"], roof: ["beds", "dish"] },
      // shops on the main lane, both ends
      { x: -27.6, z: FRONT, w: 8.4, d: 9, wall: own.cream, levels: ["windows", "windows", "gallery"], shops: ["sweets", "tandoor"], roof: ["tank", "washing"] },
      { x: 30.2, z: FRONT, w: 8, d: 8.5, wall: brick, levels: ["windows", "jharoka"], shops: ["kites", "store"], roof: ["beds", "plants"] },
      { x: 38.4, z: FRONT, w: 7.8, d: 8.5, wall: own.blue, levels: ["windows", "windows", "gallery"], shops: ["paan", "sweets"], roof: ["stairs", "tank"] },
      { x: 30.2, z: -1.2, w: 8, d: 8, wall: own.ochre, levels: ["plain", "windows"], roof: ["washing", "dish"] },
      { x: 38.4, z: -1.2, w: 7.8, d: 8, wall: plaster, levels: ["plain", "windows", "windows"], roof: ["pigeons"] },
    ];
    for (const house of houses) this.house(house);
    // the corner facing the lane belongs to the pink house
    b.kit.at(-19.2, 0, FRONT, 0, () => {
      for (const [i, goods] of (["chai", "store"] as const).entries()) b.kit.at(-1.9 + i * 3.8, 0, 0, 0, () => this.shop(goods));
      for (const x of [-2.4, 0.2, 2.6]) b.kit.at(x, FLOOR + 0.8, 0, 0, () => b.window(x < 2));
      b.kit.at(0, FLOOR * 2, 0, 0, () => {
        for (const x of [-2.2, 2.2]) b.kit.at(x, 0.8, 0, 0, () => b.window(x > 0));
        b.kit.at(0, 0.8, 0.1, 0, () => b.jharoka(0.75));
      });
    });
  }

  private house({ x, z, turn = 0, w, d, wall, levels, shops, roof = [] }: House): void {
    const { b } = this;
    const { kit, m } = b;
    const h = levels.length * FLOOR;
    kit.at(x, 0, z, turn, () => {
      kit.box(w, h, d, wall, 0, h / 2, -d / 2);
      levels.forEach((level, i) => {
        if (i) kit.at(0, i * FLOOR, 0, 0, () => b.cornice(w, -0.05));
        if (i === 0 && shops) {
          const wide = w / shops.length;
          shops.forEach((goods, s) => kit.at(-w / 2 + wide * (s + 0.5), 0, 0, 0, () => this.shop(goods)));
        } else kit.at(0, i * FLOOR, 0, 0, () => this.level(level, w, i === 0));
        // a couple of windows on the side the camera sees
        if (level !== "plain") {
          for (const at of [0.3, 0.7]) kit.at(w / 2, i * FLOOR + 0.8, -d * at, Math.PI / 2, () => b.window(this.random() > 0.45, 0.9));
        }
      });
      kit.at(0, h, 0, 0, () => {
        b.cornice(w + 0.1, 0);
        this.edge(w, d, wall);
        kit.box(w - 0.2, 0.06, d - 0.2, m.terrace, 0, 0.03, -d / 2);
        roof.forEach((thing, i) => this.onRoof(thing, i ? w * (i % 2 ? 0.2 : -0.12) : -w * 0.22, i ? -d * 0.3 : -d * 0.68));
      });
    });
  }

  private level(kind: Level, w: number, ground: boolean): void {
    const { b } = this;
    const { kit, m } = b;
    if (kind === "plain") return;
    const many = Math.max(2, Math.floor(w / 2.4));
    const step = w / many;
    for (let i = 0; i < many; i++) {
      const x = -w / 2 + step * (i + 0.5);
      const middle = many % 2 ? i === (many - 1) / 2 : i === 0;
      if (ground && middle) {
        kit.at(x, 0.1, 0.02, 0, () => b.door(1.25, 2));
        kit.box(1.9, 0.16, 0.8, m.trim, x, 0.02, 0.4);
      } else if (kind === "jharoka" && middle) kit.at(many % 2 ? x : 0, 0.95, 0.05, 0, () => b.jharoka(0.86));
      else if (kind !== "jharoka" || many % 2 || i === many - 1) kit.at(x, 0.75, 0, 0, () => b.window(this.random() > 0.4));
    }
    if (kind === "gallery") b.gallery(w - 0.2, Math.max(3, Math.round(w / 2)));
    if (kind === "balcony") {
      kit.box(w * 0.6, 0.12, 1, m.trim, 0, 0.1, 0.5);
      kit.box(w * 0.6, 0.8, 0.04, m.jali, 0, 0.55, 0.98);
    }
  }

  /** Low wall round a flat roof. */
  private edge(w: number, d: number, wall: THREE.Material): void {
    const { kit, m } = this.b;
    for (const z of [-0.12, -d + 0.12]) {
      kit.box(w, 0.8, 0.22, wall, 0, 0.4, z);
      kit.box(w + 0.1, 0.1, 0.34, m.trim, 0, 0.84, z);
    }
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) {
      kit.box(0.22, 0.8, d, wall, x, 0.4, -d / 2);
      kit.box(0.34, 0.1, d, m.trim, x, 0.84, -d / 2);
    }
  }

  private onRoof(thing: OnRoof, x: number, z: number): void {
    const { b, own } = this;
    const { kit, m } = b;
    if (thing === "stairs") return b.mumti(x, z);
    if (thing === "washing") return b.washing(x * 0.4, z);
    if (thing === "pigeons") return kit.at(x, 0, z, 0, () => b.pigeonLoft(-0.4, 0));
    if (thing === "beds") return kit.at(x, 0.06, z, 0.3, () => b.charpai());
    if (thing === "plants") {
      for (let i = 0; i < 4; i++) b.plant(x + i * 0.75, z, 0.8);
      return;
    }
    if (thing === "tank") {
      kit.box(1.5, 0.7, 1.5, m.brickDark, x, 0.35, z);
      kit.add(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 14), own.steel, x, 1.25, z);
      kit.add(new THREE.CylinderGeometry(0.18, 0.6, 0.2, 14), own.steel, x, 1.9, z);
      return;
    }
    kit.add(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 6), m.iron, x, 0.65, z);
    kit.add(new THREE.SphereGeometry(0.62, 14, 5, 0, Math.PI * 2, 0, 0.9), own.marble, x, 1.1, z, Math.PI * 0.75, 0.5);
    // the old aerial nobody took down
    kit.add(new THREE.CylinderGeometry(0.025, 0.025, 3, 5), m.iron, x + 1, 1.5, z);
    for (let i = 0; i < 5; i++) kit.box(1.1 - i * 0.16, 0.03, 0.03, m.iron, x + 1, 2.2 + i * 0.17, z);
  }

  /** One lit shop: shelves behind, a counter in front, a striped awning and its name in Urdu. */
  private shop(goods: Goods): void {
    const { b, own } = this;
    const { kit, m } = b;
    const w = 3.3;
    kit.box(w, 2.5, 0.06, m.dim, 0, 1.3, 0.02);
    for (const side of [-1, 1]) kit.box(0.24, 2.9, 0.4, m.trim, (side * w) / 2, 1.45, 0.16);
    kit.add(new THREE.PlaneGeometry(w, 0.82), own.signs[goods], 0, 3, 0.4);
    kit.box(w + 0.16, 0.96, 0.14, m.beam, 0, 3, 0.31);
    kit.add(new THREE.PlaneGeometry(w + 0.1, 1.5), own.awnings[goods], 0, 2.32, 1.02, -Math.PI / 2 + 0.38);
    for (const side of [-1, 1]) kit.box(0.05, 2.05, 0.05, m.iron, side * 1.55, 1.02, 1.66);
    kit.add(new THREE.SphereGeometry(0.1, 8, 6), m.flame, 0, 2.05, 0.8);
    kit.box(0.02, 0.4, 0.02, m.black, 0, 2.3, 0.8);
    if (goods !== "chai" && goods !== "tandoor") {
      const tins = [own.apple, own.cabYellow, own.guava, own.marble, m.tile, m.kitePink];
      for (const y of [0.95, 1.5, 2.05]) {
        kit.box(w - 0.4, 0.05, 0.3, m.beam, 0, y, 0.2);
        if (goods === "kites") continue;
        for (let i = 0; i < 9; i++) {
          kit.box(0.22, 0.2 + this.random() * 0.16, 0.18, tins[Math.floor(this.random() * tins.length)] ?? own.marble, -1.25 + i * 0.31, y + 0.16, 0.22);
        }
      }
      kit.box(w - 0.5, 0.85, 0.55, m.wood, 0, 0.42, 0.95);
      kit.box(w - 0.4, 0.07, 0.65, m.trim, 0, 0.88, 0.95);
    }
    if (goods === "chai") this.chaiStove();
    if (goods === "tandoor") this.tandoor();
    if (goods === "kites") {
      const colours = [m.kite, m.kitePink, own.flagGreen, m.tile, own.apple];
      for (let i = 0; i < 9; i++) {
        kit.box(0.5, 0.5, 0.02, colours[i % 5] ?? m.kite, -1.2 + (i % 5) * 0.6, i < 5 ? 1.8 : 1.15, 0.45 + (i % 2) * 0.05, 0, 0, Math.PI / 4);
      }
      for (let i = 0; i < 4; i++) kit.add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10), colours[i] ?? m.kite, -0.9 + i * 0.6, 1.05, 0.95);
    }
    if (goods === "sweets") {
      for (let i = 0; i < 4; i++) {
        const x = -1.05 + i * 0.7;
        kit.add(lathe([[0.27, 0], [0.32, 0.06]], 14), m.chrome, x, 0.92, 0.95);
        kit.add(new THREE.ConeGeometry(0.27, 0.34, 9), i % 2 ? own.orange : own.bread, x, 1.1, 0.95);
      }
    }
    if (goods === "paan") {
      for (let i = 0; i < 7; i++) kit.add(new THREE.SphereGeometry(0.1, 7, 5).scale(1.2, 0.35, 1), m.pad, -0.9 + i * 0.3, 0.95, 1.05);
      for (let i = 0; i < 12; i++) kit.box(0.05, 0.55, 0.02, i % 2 ? own.apple : m.chrome, -1.3 + i * 0.235, 2.2, 1.3);
    }
  }

  private chaiStove(): void {
    const { own, b } = this;
    const { kit, m } = b;
    kit.box(2.3, 0.8, 0.8, m.brickDark, 0.2, 0.4, 0.85);
    kit.box(2.4, 0.07, 0.9, m.trim, 0.2, 0.83, 0.85);
    const kettle = lathe([[0, 0], [0.24, 0], [0.29, 0.14], [0.2, 0.32], [0.09, 0.36], [0.05, 0.43], [0, 0.45]], 12);
    for (const [x, mat] of [[-0.5, own.steel], [0.3, m.brass]] as const) {
      kit.add(new THREE.TorusGeometry(0.2, 0.05, 5, 12), m.marigold, x, 0.88, 0.85, Math.PI / 2);
      kit.add(kettle, mat, x, 0.92, 0.85);
      kit.add(new THREE.TorusGeometry(0.2, 0.022, 5, 12, Math.PI), m.iron, x, 1.2, 0.85);
      kit.add(new THREE.CylinderGeometry(0.03, 0.055, 0.32, 6), mat, x + 0.3, 1.12, 0.85, 0, 0, -0.8);
    }
    for (let i = 0; i < 6; i++) kit.add(new THREE.CylinderGeometry(0.055, 0.045, 0.14, 8), own.bread, 0.85 + (i % 3) * 0.16, 0.93, 0.72 + Math.floor(i / 3) * 0.2);
  }

  private tandoor(): void {
    const { own, b } = this;
    const { kit, m } = b;
    kit.box(2.6, 0.7, 1, m.brick, 0, 0.35, 0.85);
    kit.add(lathe([[0.48, 0], [0.44, 0.2], [0.3, 0.32], [0.26, 0.3]], 14), m.clay, -0.5, 0.7, 0.85);
    kit.add(new THREE.CircleGeometry(0.27, 14), m.marigold, -0.5, 0.98, 0.85, -Math.PI / 2);
    for (let i = 0; i < 5; i++) kit.add(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), own.bread, 0.65 + (i % 2) * 0.05, 0.74 + i * 0.045, 0.85);
  }

  /** What stands about in the lane. */
  private street(): void {
    const { b } = this;
    const { kit, m } = b;
    kit.at(7, 0, 14, 0.16, () => this.rickshaw());
    kit.at(-13.2, 0, 12.6, -0.25, () => this.fruitCart());
    kit.at(33.5, 0, 13.2, -0.5, () => b.motorbike());
    // the tea stall's customers sit out in the lane
    for (const [x, turn] of [[-22, 0.1], [-18.7, -0.15]] as const) {
      kit.at(x, 0, 13.3, turn, () => {
        b.charpai();
        kit.box(1.1, 0.06, 0.5, m.beam, 0, 0.5, 1.25);
        for (const s of [-0.45, 0.45]) kit.box(0.06, 0.5, 0.4, m.beam, s, 0.25, 1.25);
        for (const s of [-0.25, 0.2]) kit.add(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 8), this.own.bread, s, 0.6, 1.25);
      });
    }
    kit.at(27.6, 0, 11.7, 0.4, () => b.hookah());
    kit.at(-15, 0, 11.6, 0, () => this.cat());
    // paper flags over the ends of the lane and across the side lanes
    this.flags([-15.2, 6.6, 9.9], [-10.6, 5.2, 9.9]);
    this.flags([-23.5, 6.8, 10.2], [-15.4, 6.8, 10.2]);
    this.flags([22.9, 5.4, 11], [34, 6.4, 10.6]);
    this.flags([-15.2, 8.6, 1], [-11.6, 8.2, 1]);
    this.low();
  }

  /** Across the lane the roofs stay low, so nobody's view of the gate is blocked. */
  private low(): void {
    const { b, own } = this;
    const roofs: [number, number, number, THREE.Material, OnRoof[]][] = [
      [-27, 22, 9, own.green, ["beds"]], [-17, 22.4, 9, b.m.brick, ["plants"]],
      [21, 23, 9, own.pink, ["beds", "plants"]], [31, 22.6, 9.6, b.m.brick, ["dish"]], [41, 22.6, 8.6, own.cream, []],
    ];
    for (const [x, z, w, wall, roof] of roofs) this.house({ x, z, w, d: 6, wall, levels: ["windows"], roof });
  }

  private flags(from: [number, number, number], to: [number, number, number]): void {
    const { b, own } = this;
    const a = new THREE.Vector3(...from);
    const c = new THREE.Vector3(...to);
    const mid = a.clone().add(c).multiplyScalar(0.5);
    mid.y -= a.distanceTo(c) * 0.12;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, c);
    b.kit.add(new THREE.TubeGeometry(curve, 12, 0.012, 4), b.m.black);
    const n = Math.round(a.distanceTo(c) / 0.42);
    const turn = -Math.atan2(c.z - a.z, c.x - a.x);
    const flag = new THREE.CircleGeometry(0.21, 3);
    curve.getPoints(n).forEach((p, i) => b.kit.add(flag, i % 2 ? own.flagGreen : own.flagWhite, p.x, p.y - 0.14, p.z, 0, turn, -Math.PI / 2));
  }

  /** Three-wheeled auto rickshaw, painted panel on the back. */
  private rickshaw(): void {
    const { own, b } = this;
    const { kit, m } = b;
    const wheel = (x: number, z: number) => {
      kit.add(new THREE.TorusGeometry(0.24, 0.09, 7, 16), m.black, x, 0.33, z);
      kit.add(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), m.chrome, x, 0.33, z, Math.PI / 2);
    };
    wheel(1.25, 0);
    wheel(-0.85, 0.62);
    wheel(-0.85, -0.62);
    kit.box(2.1, 0.16, 1.24, own.cabGreen, -0.2, 0.52, 0);
    kit.box(1, 0.55, 1.3, own.cabGreen, -0.8, 0.8, 0);
    kit.add(new THREE.PlaneGeometry(1.24, 0.9), own.truckArt, -1.335, 1.02, 0, 0, -Math.PI / 2);
    kit.box(0.06, 0.95, 1.3, own.cabGreen, -1.29, 1.02, 0);
    for (const z of [-0.62, 0.62]) {
      kit.add(new THREE.PlaneGeometry(1, 0.42), own.truckArt, -0.78, 0.82, z * 1.065, 0, z > 0 ? 0 : Math.PI);
      kit.box(0.06, 0.9, 0.06, own.cabGreen, -0.25, 1.5, z);
      kit.box(0.06, 1.35, 0.06, own.cabGreen, 0.85, 1.22, z * 0.86, 0, 0, 0.16);
    }
    kit.box(0.7, 0.16, 1.1, m.red, -0.85, 1.1, 0);
    kit.box(0.14, 0.6, 1.1, m.red, -1.2, 1.35, 0);
    kit.box(0.4, 0.14, 0.45, m.black, 0.2, 0.86, 0);
    kit.add(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.12, 0.32, 0.7), own.cabYellow, -0.22, 1.95, 0);
    kit.box(2.25, 0.09, 1.4, own.cabYellow, -0.22, 1.92, 0);
    // nose, windscreen, handlebar, lamp
    kit.add(new THREE.CylinderGeometry(0.34, 0.5, 0.75, 12), own.cabYellow, 1.02, 0.82, 0);
    kit.box(0.04, 0.68, 0.95, m.chrome, 0.86, 1.52, 0, 0, 0, 0.16);
    kit.box(0.05, 0.05, 0.8, m.iron, 0.62, 1.25, 0);
    kit.add(new THREE.SphereGeometry(0.13, 10, 8), m.flame, 1.42, 0.95, 0);
  }

  /** Rehri: a barrow on four bicycle wheels, fruit in pyramids under a bulb. */
  private fruitCart(): void {
    const { own, b } = this;
    const { kit, m } = b;
    for (const x of [-0.8, 0.8]) for (const z of [-0.55, 0.55]) {
      kit.add(new THREE.TorusGeometry(0.33, 0.035, 6, 18), m.black, x, 0.37, z);
      for (let i = 0; i < 4; i++) kit.box(0.62, 0.012, 0.012, m.chrome, x, 0.37, z, 0, 0, (i * Math.PI) / 4);
    }
    kit.box(2.4, 0.1, 1.3, m.beam, 0, 0.8, 0);
    for (const z of [-0.62, 0.62]) kit.box(2.4, 0.18, 0.05, own.truckArt, 0, 0.9, z);
    const ball = new THREE.SphereGeometry(0.095, 7, 5);
    [own.orange, own.apple, own.guava].forEach((fruit, k) => {
      for (let y = 0; y < 4; y++) {
        const n = 4 - y;
        for (let i = 0; i < n; i++) for (let j = 0; j < n + 1; j++) {
          kit.add(ball, fruit, -0.75 + k * 0.75 + (i - (n - 1) / 2) * 0.18, 0.95 + y * 0.15, (j - n / 2) * 0.18);
        }
      }
    });
    for (const x of [-1.1, 1.1]) for (const z of [-0.58, 0.58]) kit.box(0.045, 1.3, 0.045, m.rope, x, 1.5, z);
    kit.add(new THREE.PlaneGeometry(2.7, 1.7), own.awnings.store, 0, 2.18, 0, -Math.PI / 2 + 0.08);
    kit.add(new THREE.SphereGeometry(0.09, 8, 6), m.flame, 0, 1.95, 0);
  }

  private cat(): void {
    const { kit, m } = this.b;
    kit.add(new THREE.CapsuleGeometry(0.12, 0.3, 4, 8), m.black, 0, 0.2, 0, 0.9);
    kit.add(new THREE.SphereGeometry(0.11, 8, 7), m.black, 0, 0.42, 0.18);
    for (const x of [-0.06, 0.06]) {
      kit.add(new THREE.ConeGeometry(0.04, 0.09, 4), m.black, x, 0.53, 0.18);
      kit.add(new THREE.SphereGeometry(0.02, 5, 4), m.flame, x * 0.8, 0.44, 0.28);
    }
    kit.add(new THREE.TorusGeometry(0.16, 0.03, 5, 10, Math.PI), m.black, 0, 0.14, -0.3, 0, Math.PI / 2);
  }

  /** The neighbourhood mosque: red sandstone, three marble domes, two minarets. */
  private mosque(x: number, z: number): void {
    const { own, b } = this;
    const { kit, m } = b;
    const dome = lathe([[1, 0], [1.13, 0.28], [1.12, 0.62], [0.9, 1.08], [0.5, 1.45], [0.16, 1.7], [0.05, 1.86], [0.09, 1.96], [0.02, 2.1], [0, 2.4]], 20);
    kit.at(x, 0, z, 0.32, () => {
      kit.box(21, 1, 12, own.sandstone, 0, 0.5, -3);
      kit.box(18, 7, 7, own.sandstone, 0, 4.5, -4);
      for (const [dx, w, h] of [[-6, 4.6, 6.2], [0, 6.2, 8.8], [6, 4.6, 6.2]] as const) {
        kit.add(archWall(w, h, w * 0.62, h * 0.74, 0.6), own.sandstone, dx, 1, -0.4);
        kit.add(archTrim(w * 0.62, h * 0.74, 0.2, 0.14), own.marble, dx, 1, 0.2);
        kit.box(w * 0.62, h * 0.74, 0.04, m.dim, dx, 1 + h * 0.37, -0.42);
        for (const s of [-1, 1]) kit.box(0.16, h, 0.1, own.marble, dx + s * (w / 2 - 0.12), 1 + h / 2, 0.24);
        kit.box(w, 0.24, 0.9, own.marble, dx, 1 + h, -0.1);
      }
      for (const [dx, r] of [[-5.6, 1.9], [0, 2.7], [5.6, 1.9]] as const) {
        kit.add(new THREE.CylinderGeometry(r, r, 1.1, 20), own.sandstone, dx, 8.5, -4.2);
        kit.add(dome.clone().scale(r, r, r), own.marble, dx, 9, -4.2);
      }
      for (const dx of [-10, 10]) {
        kit.at(dx, 0, -0.6, 0, () => {
          kit.add(lathe([[1.15, 0], [1.05, 5], [0.95, 5.1], [0.85, 11], [0.75, 11.1], [0.7, 15.6]], 8), own.sandstone);
          for (const y of [5, 11, 15.6]) {
            kit.add(new THREE.CylinderGeometry(1.45, 0.95, 0.4, 8), own.marble, 0, y, 0);
            kit.add(new THREE.TorusGeometry(1.38, 0.06, 5, 8), own.marble, 0, y + 0.75, 0, Math.PI / 2);
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              kit.box(0.06, 0.6, 0.06, own.marble, Math.cos(a) * 1.33, y + 0.45, Math.sin(a) * 1.33);
            }
          }
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            kit.box(0.14, 1.7, 0.14, own.marble, Math.cos(a) * 0.75, 16.6, Math.sin(a) * 0.75);
          }
          kit.add(new THREE.SphereGeometry(0.34, 10, 8), m.flame, 0, 16.5, 0);
          kit.add(new THREE.CylinderGeometry(1.05, 1.15, 0.16, 8), own.marble, 0, 17.5, 0);
          kit.add(dome.clone().scale(0.78, 0.85, 0.78), own.marble, 0, 17.55, 0);
        });
      }
    });
  }

  /** Everything further off: plain blocks with lit windows, lost in the haze. */
  private rooftops(): void {
    const { b, own, random } = this;
    const { kit, m } = b;
    const pane = new THREE.PlaneGeometry(0.8, 1.25);
    const walls = [own.far, own.farWarm, m.brickDark, own.far, own.farWarm];
    const taken = (x: number, z: number) =>
      (x > -36 && x < 47 && z > -22 && z < 31) || (x > 3 && x < 39 && z > -48 && z < 0);
    for (let cx = -64; cx < 78; cx += 9.4) {
      for (let cz = -68; cz < 44; cz += 9.4) {
        const x = cx + random() * 1.6;
        const z = cz + random() * 1.6;
        if (taken(x, z) || Math.hypot(x - 5, z + 4) > 68) continue;
        const front = z > 12;
        const w = 6.6 + random() * 1.8;
        const d = 6.6 + random() * 1.8;
        const h = front ? 3.2 : 6 + Math.floor(random() * 4) * 2.6;
        const wall = walls[Math.floor(random() * walls.length)] ?? own.far;
        kit.box(w, h, d, wall, x, h / 2, z);
        kit.box(w - 0.5, 0.05, d - 0.5, m.lane, x, h + 0.03, z);
        for (const s of [-1, 1]) {
          kit.box(w, 0.7, 0.2, wall, x, h + 0.35, z + s * (d / 2 - 0.1));
          kit.box(0.2, 0.7, d, wall, x + s * (w / 2 - 0.1), h + 0.35, z);
        }
        if (random() > 0.4) kit.box(2.4, 2.3, 2.2, wall, x - w * 0.2, h + 1.15, z - d * 0.2);
        else kit.add(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 10), own.steel, x + 1, h + 0.9, z - 1);
        for (let y = h - 1.7; y > Math.max(1, h - 8); y -= 2.7) {
          for (const s of [-0.3, 0, 0.3]) {
            kit.add(pane, random() > 0.62 ? m.dim : m.dark, x + s * w, y, z + d / 2 + 0.02);
            kit.add(pane, random() > 0.62 ? m.dim : m.dark, x + w / 2 + 0.02, y, z + s * d, 0, Math.PI / 2);
          }
        }
      }
    }
  }
}

/** The old-city neighbourhood round the haveli. */
export function buildMohalla(b: Builder): void {
  new Mohalla(b).build();
}
