import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FINDS, type FindId, type Notebook } from "../finds.ts";
import { lathe } from "./kit.ts";
import { clump, leafPaints } from "./leaves.ts";
import { painted } from "./left.ts";
import { seeded, sign } from "./textures.ts";

type Parts = THREE.BufferGeometry[];
interface Spot {
  x: number;
  z: number;
  /** Height above the ground. */
  up?: number;
  size: number;
  turn?: number;
  /** Middle of the thing, for taps and for the camera. */
  mid: number;
  reach: number;
  back: number;
}

/** Bigger than life, or nobody would find an owl from across the city. */
export const SPOTS: Record<FindId, Spot> = {
  kite: { x: -36, z: 9, up: 9, size: 1.5, mid: 0, reach: 2.4, back: 17 },
  owlet: { x: -47.5, z: 10.5, size: 1.5, turn: -1.4, mid: 2.4, reach: 1.9, back: 15 },
  hornbill: { x: -62, z: 5, size: 1.2, turn: -0.5, mid: 3.6, reach: 2.4, back: 18 },
  bats: { x: 2.5, z: 4, size: 1.3, turn: -1.57, mid: 3.4, reach: 2.8, back: 20 },
  tiger: { x: -68, z: 9, size: 1.3, turn: -0.9, mid: 1.6, reach: 2, back: 13 },
  devil: { x: -18.5, z: 8.5, size: 1.3, mid: 3, reach: 2.6, back: 20 },
  haveli: { x: -39, z: 11, size: 0.9, mid: 3, reach: 3.2, back: 30 },
  waris: { x: -56, z: 9, size: 0.9, mid: 2, reach: 2.8, back: 22 },
  leopard: { x: 21, z: -11, size: 1.7, turn: -0.5, mid: 1.9, reach: 2.8, back: 19 },
  monkey: { x: 26.5, z: 4, size: 1.6, turn: -1.2, mid: 1.6, reach: 2.2, back: 15 },
  porcupine: { x: 20, z: 5, size: 1.7, turn: -0.4, mid: 0.9, reach: 2, back: 14 },
  kalij: { x: 25, z: -4, size: 1.7, turn: 2.8, mid: 1.1, reach: 2, back: 15 },
  deer: { x: 61, z: 1, size: 1.6, turn: -2.6, mid: 1.6, reach: 2.3, back: 17 },
  pansy: { x: 49, z: 6.5, size: 1.2, turn: -0.9, mid: 1.6, reach: 1.9, back: 13 },
  daudi: { x: 33, z: 7, size: 1.5, mid: 0.9, reach: 2.1, back: 14 },
  savour: { x: 56.5, z: 4.5, size: 0.9, mid: 2, reach: 2.8, back: 22 },
};

const ball = (rx: number, ry: number, rz: number, x: number, y: number, z: number, colour: string, tilt = 0) =>
  painted(new THREE.SphereGeometry(1, 12, 8).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z), colour);
const cone = (r: number, h: number, x: number, y: number, z: number, colour: string, tilt = 0, lean = 0) =>
  painted(new THREE.ConeGeometry(r, h, 7).rotateZ(tilt).rotateX(lean).translate(x, y, z), colour);
const rod = (r: number, h: number, x: number, y: number, z: number, colour: string, tilt = 0) =>
  painted(new THREE.CylinderGeometry(r * 0.8, r, h, 7).rotateZ(tilt).translate(x, y, z), colour);
const slab = (w: number, h: number, d: number, x: number, y: number, z: number, colour: string, tilt = 0) =>
  painted(new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), colour);
const pair = (build: (side: 1 | -1) => THREE.BufferGeometry): Parts => [build(1), build(-1)];
const eyes = (r: number, x: number, y: number, z: number, colour = "#120c16"): Parts => pair((s) => ball(r, r, r, x, y, s * z, colour));
const legs = (xs: number[], h: number, wide: number, r: number, colour: string): Parts =>
  xs.flatMap((x) => pair((s) => rod(r, h, x, h / 2, s * wide, colour)));

const trunk = (h: number) => rod(0.2, h, 0, h / 2, 0, "#6b4a34");
const crown = (at: [number, number, number, number][]): THREE.BufferGeometry =>
  mergeGeometries(at.map(([x, y, z, r], i) => clump(r * 1.05, i + 70, 34).translate(x, y, z)));

/** Two wings that open and close along the body. `sheet` is one of them, lying flat. */
interface Wings {
  sheet: THREE.BufferGeometry;
  at: [number, number, number];
  beat: number;
  lift: number;
  swing: number;
}
interface Made {
  body: Parts;
  leaves?: THREE.BufferGeometry;
  wings?: Wings;
}

function sheet(points: [number, number][], colour: string): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)));
  return painted(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), colour);
}

function butterfly(main: string, edge: string, spot: string): Wings {
  const rim: [number, number][] = [[0.1, 0], [0.75, 0.75], [0.55, 1.15], [0, 0.85], [-0.45, 0.95], [-0.6, 0.45], [-0.1, 0]];
  const inner = rim.map(([x, z]): [number, number] => [x * 0.8, z * 0.8 + 0.02]);
  return {
    sheet: mergeGeometries([
      sheet(rim, edge),
      ...[0.012, -0.012].map((y) => sheet(inner, main).translate(0, y, 0)),
      ...[0.024, -0.024].flatMap((y) => [[0.36, 0.62], [-0.3, 0.5]].map(([x = 0, z = 0]) =>
        painted(new THREE.CircleGeometry(0.09, 8).rotateX(-Math.PI / 2).translate(x, y, z), spot))),
    ]),
    at: [0, 1.75, 0], beat: 3.2, lift: 0.75, swing: 0.6,
  };
}

function flowers(colours: string[], n: number, seed: number): Parts {
  const random = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.4;
    const r = Math.sqrt(i / n) * 1.5;
    const h = 0.5 + random() * 0.5;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    return [rod(0.04, h, x, h / 2, z, "#3f7a3a"), ball(0.2, 0.15, 0.2, x, h, z, colours[i % colours.length] ?? "#f2a21e")];
  }).flat();
}

const MAKE: Record<Exclude<FindId, "haveli" | "waris" | "savour">, () => Made> = {
  kite: () => ({
    body: [
      ball(0.62, 0.17, 0.19, 0, 0, 0, "#6b4a30"), ball(0.2, 0.17, 0.16, 0.6, 0.06, 0, "#8a6a4a"),
      cone(0.07, 0.22, 0.82, 0.03, 0, "#e2b13a", -Math.PI / 2 - 0.3), ...eyes(0.04, 0.68, 0.1, 0.13),
      // the forked tail that tells a kite from an eagle
      ...pair((s) => painted(new THREE.BoxGeometry(0.62, 0.03, 0.16).rotateY(s * 0.22).translate(-0.8, 0, s * 0.1), "#4d3421")),
    ],
    wings: { sheet: sheet([[0.3, 0], [0.42, 0.9], [0.1, 2], [-0.25, 1.9], [-0.3, 0.9], [-0.28, 0]], "#5c3f28"), at: [0, 0.06, 0], beat: 0.9, lift: 0.12, swing: 0.1 },
  }),
  owlet: () => ({
    body: [
      slab(1.1, 1.5, 2.6, 0, 0.7, 0, "#8d4632"), slab(1.2, 0.16, 2.7, 0, 1.5, 0, "#b06a4c"),
      ball(0.36, 0.5, 0.38, 0, 2.05, 0, "#7d644a"), ball(0.22, 0.38, 0.28, 0.18, 2, 0, "#e6d9c0"),
      ball(0.34, 0.3, 0.38, 0.05, 2.65, 0, "#7d644a"),
      ...pair((s) => ball(0.08, 0.16, 0.16, 0.32, 2.68, s * 0.16, "#f2ead6")),
      ...eyes(0.105, 0.36, 2.68, 0.16, "#ffc928"), ...eyes(0.055, 0.43, 2.72, 0.16),
      cone(0.06, 0.16, 0.42, 2.56, 0, "#d9b44a", Math.PI),
    ],
  }),
  hornbill: () => ({
    leaves: crown([[-0.9, 3.3, -0.7, 1.05], [0.5, 3.9, -1, 1.1], [-0.2, 4.6, -0.8, 0.8]]),
    body: [
      trunk(2.8),
      rod(0.09, 2.6, 0.6, 2.7, 0.35, "#5a3b26", Math.PI / 2),
      ball(0.55, 0.36, 0.3, 0.7, 3.2, 0.35, "#98938f", 0.5), ball(0.26, 0.25, 0.22, 1.18, 3.62, 0.35, "#aaa5a0"),
      cone(0.13, 0.85, 1.7, 3.5, 0.35, "#e8d9a4", -Math.PI / 2 - 0.35), cone(0.08, 0.32, 1.46, 3.76, 0.35, "#3a332e", -Math.PI / 2),
      ...pair((s) => ball(0.045, 0.045, 0.045, 1.3, 3.68, 0.35 + s * 0.19, "#b3261e")),
      slab(1.3, 0.06, 0.24, -0.35, 2.75, 0.35, "#7f7a78", 0.55),
    ],
  }),
  bats: () => ({
    leaves: crown([[0, 4.8, 0, 1.3], [-0.9, 4.4, 1, 0.95], [-0.9, 4.4, -1, 0.95]]),
    body: [
      trunk(4),
      painted(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6).rotateX(Math.PI / 2).translate(0.6, 3.7, 0), "#5a3b26"),
      ...[-1.5, 0, 1.4].flatMap((z) => [
        ball(0.26, 0.6, 0.3, 0.6, 2.95, z, "#241c22"), ball(0.24, 0.22, 0.22, 0.66, 2.24, z, "#a8622c"),
        cone(0.09, 0.2, 0.86, 2.16, z, "#7d4520", -Math.PI / 2 - 0.4),
        ...pair((s) => cone(0.07, 0.2, 0.6, 2.02, z + s * 0.13, "#241c22", Math.PI)),
        ...pair((s) => ball(0.04, 0.04, 0.04, 0.84, 2.27, z + s * 0.1, "#ffcf6b")),
        ...pair((s) => ball(0.12, 0.62, 0.1, 0.72, 2.95, z + s * 0.24, "#3a2c34")),
      ]),
    ],
  }),
  tiger: () => ({
    body: [...flowers(["#f2a21e", "#e8741c", "#ffd04a"], 16, 3), ball(0.42, 0.06, 0.06, 0, 1.75, 0, "#1c1216")],
    wings: butterfly("#ec7d1f", "#1d1216", "#fff3dc"),
  }),
  devil: () => ({
    leaves: crown([[0, 3, 0, 1.25], [0.6, 3.9, 0.2, 0.95], [-0.7, 3.8, -0.2, 0.9], [0, 4.7, 0, 0.75]]),
    body: [
      trunk(2.6),
      ...Array.from({ length: 34 }, (_, i) => {
        const a = i * 2.4;
        const y = 2.3 + (i / 34) * 2.9;
        const r = 1.45 - Math.abs(y - 3.3) * 0.34;
        return painted(new THREE.IcosahedronGeometry(0.17, 0).translate(Math.cos(a) * r, y, Math.sin(a) * r), "#dcebb4");
      }),
    ],
  }),
  leopard: () => ({
    body: [
      painted(new THREE.DodecahedronGeometry(1.2, 0).scale(1.35, 0.5, 0.8).translate(0, 0.35, 0), "#77716c"),
      ball(0.95, 0.34, 0.34, 0, 1.2, 0, "#d9a04a"), ball(0.33, 0.3, 0.29, 1.05, 1.52, 0, "#dfa952"),
      ball(0.16, 0.12, 0.16, 1.33, 1.44, 0, "#f3e2bd"), ball(0.05, 0.05, 0.06, 1.48, 1.49, 0, "#2a1512"),
      ...pair((s) => ball(0.08, 0.11, 0.08, 0.98, 1.82, s * 0.2, "#b57f35")),
      ...eyes(0.05, 1.31, 1.6, 0.13, "#b9f06a"),
      ...pair((s) => ball(0.42, 0.11, 0.11, 0.95, 0.98, s * 0.22, "#d9a04a")),
      painted(new THREE.TorusGeometry(0.55, 0.08, 6, 12, Math.PI * 0.9).rotateZ(Math.PI).translate(-1.35, 1.25, 0), "#c48d3c"),
      ...Array.from({ length: 30 }, (_, i) => {
        const x = -0.72 + (i % 10) * 0.16;
        const up = 0.35 + Math.floor(i / 10) * 0.42;
        const side = i % 2 ? 1 : -1;
        const round = Math.sqrt(Math.max(0, 1 - (x / 0.95) ** 2));
        return ball(0.06, 0.05, 0.05, x, 1.2 + Math.sin(up) * 0.34 * round, side * Math.cos(up) * 0.34 * round, "#2c1a10");
      }),
    ],
  }),
  monkey: () => ({
    body: [
      painted(new THREE.DodecahedronGeometry(0.9, 0).scale(1, 0.55, 1).translate(0, 0.3, 0), "#7d7770"),
      ball(0.4, 0.52, 0.38, 0, 1.2, 0, "#a27a50"), ball(0.24, 0.36, 0.26, 0.2, 1.15, 0, "#c9a67c"),
      ball(0.31, 0.31, 0.31, 0.12, 1.95, 0, "#a27a50"), ball(0.17, 0.22, 0.22, 0.33, 1.92, 0, "#dc9a86"),
      ...eyes(0.04, 0.49, 1.98, 0.09), ball(0.1, 0.08, 0.1, 0.48, 1.84, 0, "#e7ad99"),
      ...pair((s) => ball(0.05, 0.1, 0.09, 0.08, 1.98, s * 0.31, "#dc9a86")),
      ...pair((s) => rod(0.09, 0.8, 0.38, 1.25, s * 0.26, "#a27a50", 0.8)),
      ...pair((s) => ball(0.34, 0.13, 0.14, 0.26, 0.78, s * 0.3, "#946d46")),
      rod(0.06, 0.9, -0.5, 1, 0, "#946d46", 0.7),
      // it has already found someone's samosa
      cone(0.17, 0.26, 0.74, 1.52, 0, "#d99a3d"),
    ],
  }),
  porcupine: () => ({
    body: [
      ball(0.72, 0.45, 0.45, 0, 0.55, 0, "#3a2e2c"), ball(0.3, 0.26, 0.24, 0.75, 0.48, 0, "#4b3b37"),
      ball(0.08, 0.08, 0.09, 1.04, 0.44, 0, "#171013"), ...eyes(0.04, 0.92, 0.58, 0.15, "#fff0c0"),
      ...legs([-0.35, 0.35], 0.24, 0.24, 0.08, "#2b211f"),
      ...Array.from({ length: 48 }, (_, i) => {
        const across = ((i % 8) / 7 - 0.5) * 2.3;
        const row = Math.floor(i / 8);
        const x = 0.35 - row * 0.19;
        const g = new THREE.ConeGeometry(0.035, 0.95, 4).translate(0, 0.72, 0).rotateZ(0.45 + row * 0.13).rotateX(across * 0.62).translate(x, 0.5, 0);
        return painted(g, i % 2 ? "#f0e6d2" : "#5a4a42");
      }),
    ],
  }),
  kalij: () => ({
    body: [
      ball(0.58, 0.36, 0.32, 0, 0.75, 0, "#26283c", 0.15), ball(0.17, 0.32, 0.16, 0.5, 1.08, 0, "#26283c", -0.3),
      ball(0.17, 0.16, 0.15, 0.62, 1.4, 0, "#26283c"), ...pair((s) => ball(0.11, 0.1, 0.05, 0.67, 1.4, s * 0.12, "#c8232c")),
      cone(0.05, 0.18, 0.86, 1.38, 0, "#e9dfc2", -Math.PI / 2), cone(0.06, 0.4, 0.42, 1.6, 0, "#e5e2ee", 1.1),
      ...[0, 1, 2].map((i) => slab(1.05, 0.05, 0.14, -0.88, 0.88 - i * 0.1, 0, i ? "#2f3350" : "#3f4568", -0.35 + i * 0.12)),
      ...[0, 1, 2, 3].map((i) => slab(0.05, 0.1, 0.5, -0.45 + i * 0.12, 1.02, 0, "#d8d8e2")),
      ...legs([0.05], 0.5, 0.13, 0.04, "#a39a8c"),
    ],
  }),
  deer: () => ({
    body: [
      ball(0.78, 0.36, 0.32, 0, 1.2, 0, "#a85d30"), ball(0.5, 0.18, 0.24, 0, 0.98, 0, "#ecd9bd"),
      ...legs([-0.5, 0.5], 0.98, 0.17, 0.07, "#7d4423"),
      rod(0.15, 0.8, 0.78, 1.62, 0, "#a85d30", -0.5), ball(0.3, 0.19, 0.17, 1.08, 2, 0, "#a85d30", -0.25),
      ball(0.06, 0.06, 0.07, 1.36, 1.92, 0, "#1d1214"), ...eyes(0.045, 1.14, 2.08, 0.15),
      ...pair((s) => ball(0.07, 0.2, 0.11, 0.88, 2.22, s * 0.22, "#8c4c27")),
      ...pair((s) => rod(0.04, 0.5, 0.9, 2.4, s * 0.1, "#e2cfa8", 0.35)),
      ball(0.12, 0.16, 0.09, -0.8, 1.32, 0, "#f6ecd9"),
    ],
  }),
  pansy: () => ({
    body: [...flowers(["#f6f0ff", "#c99be8"], 14, 8), ball(0.42, 0.06, 0.06, 0, 1.75, 0, "#1c1216")],
    wings: butterfly("#2f6fe0", "#241a2c", "#ff9a4a"),
  }),
  daudi: () => ({
    body: [-1.05, 0, 1.05].flatMap((x, i) => [
      painted(lathe([[0, 0], [0.3, 0], [0.42, 0.55], [0.48, 0.6], [0, 0.6]], 12).translate(x, 0, 0), "#b3583a"),
      ...Array.from({ length: 9 }, (_, k) => {
        const a = k * 2.4;
        const r = Math.sqrt(k / 9) * 0.5;
        return painted(new THREE.IcosahedronGeometry(0.21, 0).translate(x + Math.cos(a) * r, 1.12 - r * 0.45, Math.sin(a) * r), ["#ffd23e", "#e65aa0", "#fbf6ea"][i] ?? "#ffd23e");
      }),
      ball(0.46, 0.26, 0.46, x, 0.72, 0, "#3a7040"),
    ]),
  }),
};

/** Narrow shopfront with an awning, a lit door and a pot on the fire outside. */
function restaurant(floors: number, wall: string, trim: string): Parts {
  const h = 1.7;
  const parts: Parts = [
    slab(5.2, 0.16, 5, 0, 0.08, 0.6, "#8f7f70"),
    ...Array.from({ length: floors }, (_, f) => [
      slab(4.4, h, 3, 0, 0.16 + h * (f + 0.5), -0.4, f % 2 ? "#ead2a0" : wall),
      slab(4.7, 0.12, 3.4, 0, 0.16 + h * (f + 1), -0.3, trim),
      ...(f === 0 ? [] : [-1.4, 0, 1.4].map((x) => slab(0.8, 0.95, 0.06, x, 0.1 + h * (f + 0.5), 1.12, "#ffd88a"))),
    ]).flat(),
    slab(1.3, 1.35, 0.06, -1.2, 0.84, 1.12, "#ffd88a"),
    ...Array.from({ length: 8 }, (_, i) => painted(new THREE.BoxGeometry(0.58, 0.06, 1.2).rotateX(0.35).translate(-2.04 + i * 0.58, 1.72, 1.6), i % 2 ? "#fbf3e0" : trim)),
    // the deg, over a fire
    painted(lathe([[0, 0], [0.42, 0.05], [0.5, 0.35], [0.36, 0.6], [0.42, 0.66], [0, 0.66]], 14).translate(1.2, 0.42, 1.9), "#c98a4a"),
    slab(0.8, 0.26, 0.8, 1.2, 0.29, 1.9, "#5a2a20"), slab(0.5, 0.14, 0.06, 1.2, 0.3, 2.32, "#ff8a2a"),
  ];
  for (const x of [-1.9, -0.6]) parts.push(rod(0.05, 0.4, x, 0.36, 2.4, "#5a3b26"), painted(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 12).translate(x, 0.58, 2.4), "#d9b27a"));
  return parts;
}

interface Shown {
  id: FindId;
  spot: Spot;
  group: THREE.Group;
  wings: { mesh: THREE.Mesh; side: number; made: Wings }[];
}

/** Animals, flowers and places to eat, hidden along the road. */
export class Finds {
  readonly group = new THREE.Group();
  private readonly all: Shown[];
  private readonly stars: THREE.InstancedMesh;
  private readonly notebook: Notebook;

  constructor(ground: (x: number, z: number) => number, notebook: Notebook) {
    this.notebook = notebook;
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide });
    this.all = FINDS.map(({ id, urdu }) => {
      const spot = SPOTS[id];
      const group = new THREE.Group();
      group.position.set(spot.x, Math.max(ground(spot.x, spot.z), -0.6) + (spot.up ?? 0), spot.z);
      group.rotation.y = spot.turn ?? 0;
      group.scale.setScalar(spot.size);
      const eats = id === "haveli" || id === "waris" || id === "savour";
      const made: Made = !eats ? MAKE[id]() : { body: id === "haveli" ? restaurant(3, "#c2703f", "#1f7a8a") : id === "waris" ? restaurant(2, "#b4543c", "#b3262b") : restaurant(2, "#d8d4cc", "#2f8a4d") };
      const body = new THREE.Mesh(mergeGeometries(made.body), paint);
      body.castShadow = body.receiveShadow = true;
      group.add(body);
      if (made.leaves) {
        const leaves = new THREE.Mesh(made.leaves, leafPaints().leaf);
        leaves.castShadow = leaves.receiveShadow = true;
        group.add(leaves);
      }
      if (eats) {
        const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: sign(urdu, "#5a1420", "#ffe2a0") }));
        board.position.set(0, id === "haveli" ? 5.9 : 4.2, 1.3);
        group.add(board);
      }
      const wings = made.wings ? [1, -1].map((side) => this.wing(made.wings as Wings, side, paint, group)) : [];
      this.group.add(group);
      return { id, spot, group, wings };
    });
    this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3).scale(0.7, 1.2, 0.7), new THREE.MeshBasicMaterial({ color: "#ffe08a", fog: false }), FINDS.length);
    this.stars.frustumCulled = false;
    this.group.add(this.stars);
  }

  private wing(made: Wings, side: number, paint: THREE.Material, group: THREE.Group): Shown["wings"][number] {
    const mesh = new THREE.Mesh(made.sheet, paint);
    mesh.position.set(...made.at);
    mesh.scale.z = side;
    group.add(mesh);
    return { mesh, side, made };
  }

  update(seconds: number, still: boolean, open: FindId | null): void {
    const now = still ? 0 : seconds;
    const m = new THREE.Matrix4();
    let stars = 0;
    for (const { id, spot, group, wings } of this.all) {
      for (const { mesh, side, made } of wings) mesh.rotation.x = -side * (made.lift + Math.sin(now * made.beat) * made.swing);
      // holds still while someone reads about it
      if (id === "kite" && open !== "kite") {
        const a = now * 0.35;
        group.position.x = spot.x + Math.cos(a) * 5;
        group.position.z = spot.z + Math.sin(a) * 3;
        group.rotation.y = -a - Math.PI / 2;
      }
      if (this.notebook.has(id)) continue;
      const over = spot.reach + spot.mid * spot.size + 0.6 + Math.sin(now * 2 + spot.x) * 0.2;
      m.makeRotationY(now * 1.5).setPosition(group.position.x, group.position.y + over, group.position.z);
      this.stars.setMatrixAt(stars++, m);
    }
    this.stars.count = stars;
    this.stars.instanceMatrix.needsUpdate = true;
  }

  whereIs(id: FindId): { at: THREE.Vector3; back: number } {
    const { spot, group } = this.all.find((f) => f.id === id) as Shown;
    return { at: group.position.clone().setY(group.position.y + spot.mid * spot.size), back: spot.back };
  }

  /** The nearest one under a tap. A little generous, for fingers. */
  at(ray: THREE.Raycaster): FindId | null {
    let best: { id: FindId; far: number } | null = null;
    for (const { id, spot } of this.all) {
      const { at } = this.whereIs(id);
      if (ray.ray.distanceToPoint(at) > spot.reach) continue;
      const far = ray.ray.origin.distanceTo(at);
      if (!best || far < best.far) best = { id, far };
    }
    return best?.id ?? null;
  }
}
