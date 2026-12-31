import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { FINDS, type FindId, type Notebook } from "../finds.ts";
import { type Bloom, bloom, bloomPaint, patch, WINGS, wingSheet } from "./blooms.ts";
import { eatery, type EateryId, isEatery } from "./eateries.ts";
import { lathe, sizedBox } from "./kit.ts";
import { card, clump, type Draw, leafPaints } from "./leaves.ts";
import { model, type ModelName } from "./models.ts";
import { wear } from "./surfaces.ts";
import { seeded } from "./textures.ts";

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
  kalij: { x: 25, z: -4, size: 1.7, turn: -0.35, mid: 0.7, reach: 2, back: 15 },
  deer: { x: 61, z: 1, size: 1.6, turn: -2.6, mid: 1.6, reach: 2.3, back: 17 },
  pansy: { x: 49, z: 6.5, size: 1.2, turn: -0.9, mid: 1.6, reach: 1.9, back: 13 },
  daudi: { x: 33, z: 7, size: 1.5, mid: 0.9, reach: 2.1, back: 14 },
  savour: { x: 56.5, z: 4.5, size: 0.9, mid: 2, reach: 2.8, back: 22 },
};

interface Placed {
  name: ModelName;
  long: number;
  at?: [x: number, y: number, z: number];
  turn?: number;
}
interface Painted {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}
/** Two wings that open and close along the body. */
interface Wings {
  picture: Draw;
  size: number;
  at: [number, number, number];
}
interface Made {
  models?: Placed[];
  parts?: Painted[];
  wings?: Wings;
}

const bark = wear(new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 1 }), "wood", 0.6, 1.6, "#8a7060");
const stone = wear(new THREE.MeshStandardMaterial({ color: "#77716c", roughness: 1 }), "earth", 2.2, 1.6, "#b4aca4");
const bricks = wear(new THREE.MeshStandardMaterial({ color: "#8d4632", roughness: 1 }), "brick", 1.5);
const clay = new THREE.MeshStandardMaterial({ color: "#a8573a", roughness: 0.9 });
const dark = new THREE.MeshStandardMaterial({ color: "#1c1216", roughness: 0.8 });

/** Spread the picture over a shape by where it is, so it isn't stretched. */
function byPlace(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const at = g.getAttribute("position");
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) uv.set([at.getX(i) + at.getY(i) * 0.6, at.getZ(i) + at.getY(i) * 0.8], i * 2);
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function rock(wide: number, high: number, deep: number, seed: number): Painted {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 4).deleteAttribute("uv").deleteAttribute("normal"));
  const at = g.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const lump = 1 + Math.sin(x * 3.1 + seed) * 0.09 + Math.sin(y * 4.3 + z * 2.7 + seed * 2) * 0.08 + Math.sin(z * 7.9 + x * 6.1) * 0.035;
    // flattened on top, to lie or sit on
    at.setXYZ(i, x * lump * wide, Math.min(y * lump, 0.72 + Math.sin(x * 9 + z * 7) * 0.02) * high, z * lump * deep);
  }
  g.computeVertexNormals();
  return { geometry: byPlace(g), material: stone };
}

/** A branch or trunk along a bent line, thinner towards the end. */
function limb(points: [number, number, number][], from: number, to: number): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = 16;
  const sides = 9;
  const g = new THREE.TubeGeometry(line, steps, 1, sides);
  const at = g.getAttribute("position");
  const middle = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    const along = Math.floor(i / (sides + 1)) / steps;
    line.getPointAt(along, middle);
    const r = (from + (to - from) * along) * (1 + Math.sin(i * 2.7) * 0.06);
    at.setXYZ(i, middle.x + (at.getX(i) - middle.x) * r, middle.y + (at.getY(i) - middle.y) * r, middle.z + (at.getZ(i) - middle.z) * r);
  }
  return byPlace(g);
}
const wood = (...limbs: THREE.BufferGeometry[]): Painted => ({ geometry: mergeGeometries(limbs), material: bark });
const crown = (at: [number, number, number, number][]): Painted => ({
  geometry: mergeGeometries(at.map(([x, y, z, r], i) => clump(r * 1.05, i + 70, 46).translate(x, y, z))),
  material: leafPaints().leaf,
});
const flowers = (kind: Bloom, geometry: THREE.BufferGeometry): Painted => ({ geometry, material: bloomPaint(kind) });
const bush = (r: number, high: number): Painted => ({
  geometry: mergeGeometries(Array.from({ length: 9 }, (_, i) => clump(r * 0.42, i + 20, 14).translate(Math.cos(i * 2.4) * Math.sqrt(i / 9) * r, high, Math.sin(i * 2.4) * Math.sqrt(i / 9) * r))),
  material: leafPaints().leafDark,
});

const thorax = (): Painted => ({
  geometry: mergeGeometries([
    lathe([[0, -0.5], [0.035, -0.42], [0.05, -0.2], [0.045, 0], [0.075, 0.08], [0.07, 0.22], [0.045, 0.27], [0.055, 0.33], [0, 0.4]], 9).rotateZ(-Math.PI / 2),
    ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.006, 0.004, 0.42, 4).translate(0, 0.21, 0).rotateZ(-1).rotateY(s * 0.4).translate(0.36, 0.02, 0)),
  ]).translate(0, 1.75, 0),
  material: dark,
});

const MAKE: Record<Exclude<FindId, EateryId>, () => Made> = {
  kite: () => ({ models: [{ name: "kite", long: 3.2, at: [-1.4, -0.5, 0] }] }),
  owlet: () => ({
    models: [{ name: "owlet", long: 1.15, at: [-0.5, 1.6, 0] }],
    parts: [{ geometry: mergeGeometries([sizedBox(1.1, 1.5, 2.6).translate(0, 0.75, 0), sizedBox(1.25, 0.14, 2.75).translate(0, 1.55, 0)]), material: bricks }],
  }),
  hornbill: () => ({
    models: [{ name: "hornbill", long: 1.75, at: [1.75, 2.55, 0.4], turn: Math.PI }],
    parts: [
      wood(limb([[-0.3, 0, -0.3], [-0.2, 1.4, -0.35], [-0.3, 3, -0.5]], 0.24, 0.13), limb([[-0.3, 2.1, -0.4], [0.2, 2.6, 0.2], [1.1, 2.75, 0.4], [2.1, 2.9, 0.35]], 0.11, 0.035), limb([[1.2, 2.77, 0.4], [1.6, 3.1, 0.7]], 0.04, 0.015)),
      crown([[-1.1, 3.3, -0.9, 1.05], [0.2, 4.2, -1.1, 1.1], [-0.6, 4.8, -0.8, 0.8], [2.1, 3, 0.3, 0.45]]),
    ],
  }),
  bats: () => ({
    models: [-1.5, 0, 1.4].map((z, i): Placed => ({ name: "bat", long: 4, at: [0.55 + i * 0.1, 3.72 - i * 0.05, z], turn: [2.2, 1.2, 1.9][i] ?? 0 })),
    parts: [
      wood(limb([[0, 0, 0], [0.1, 2, 0], [-0.1, 4.3, 0]], 0.27, 0.16), limb([[0, 3.5, 0], [0.5, 3.75, 0.7], [0.65, 3.7, 1.5], [0.8, 3.7, 2.4]], 0.11, 0.04), limb([[0, 3.5, 0], [0.5, 3.75, -0.7], [0.55, 3.72, -1.6], [0.7, 3.8, -2.3]], 0.11, 0.04)),
      crown([[-0.3, 5, 0, 1.3], [-1, 4.5, 1.1, 1], [-1, 4.5, -1.1, 1]]),
    ],
  }),
  tiger: () => ({
    parts: [bush(1.35, 0.35), flowers("marigold", patch(34, 1.2, 0.2, ["#f59a1c", "#e8741c", "#ffc63a"], [0.6, 0.85], 3)), thorax()],
    wings: { picture: WINGS.tiger, size: 1.25, at: [0.1, 1.75, 0] },
  }),
  devil: () => {
    const heads: [number, number, number, number][] = [[0, 3, 0, 1.25], [0.6, 3.9, 0.2, 0.95], [-0.7, 3.8, -0.2, 0.9], [0, 4.7, 0, 0.75]];
    const random = seeded(12);
    // the small greenish-white flowers sit in round bunches on the outside of the crown
    const bunches = heads.flatMap(([x, y, z, r]) => Array.from({ length: 13 }, () => {
      const out = new THREE.Vector3(random() * 2 - 1, random() * 1.4 - 0.4, random() * 1.6 - 0.4).normalize().multiplyScalar(r * 1.08);
      return mergeGeometries(Array.from({ length: 7 }, (_, k) => bloom(0.075, k % 2 ? "#f6ffd0" : "#fffbe6", 1).rotateX(random() * 1.5).rotateZ(random() * 1.5 - 0.7)
        .translate(x + out.x + (random() - 0.5) * 0.24, y + out.y + (random() - 0.5) * 0.24, z + out.z + (random() - 0.5) * 0.24)));
    }));
    return { parts: [wood(limb([[0, 0, 0], [0.08, 1.4, 0], [0, 3.6, 0]], 0.25, 0.12)), crown(heads), flowers("small", mergeGeometries(bunches))] };
  },
  leopard: () => ({
    models: [{ name: "leopard", long: 2.5, at: [-1.45, 0.6, -0.72] }],
    parts: [rock(2.15, 1.12, 1.5, 1)],
  }),
  monkey: () => ({
    models: [{ name: "monkey", long: 1.6, at: [-0.9, 0.55, 0] }],
    parts: [rock(1.15, 0.8, 1.05, 4)],
  }),
  porcupine: () => ({ models: [{ name: "porcupine", long: 1.7, at: [-0.8, 0, 0] }] }),
  kalij: () => ({ models: [{ name: "kalij", long: 2.4, at: [-1.5, -0.2, 0] }] }),
  deer: () => ({ models: [{ name: "deer", long: 2.7, at: [-1.35, -0.1, -0.5] }] }),
  pansy: () => ({
    parts: [bush(1.35, 0.35), flowers("small", patch(44, 1.2, 0.14, ["#f6f0ff", "#c99be8", "#e7d2f6"], [0.6, 0.85], 8)), thorax()],
    wings: { picture: WINGS.pansy, size: 1.25, at: [0.1, 1.75, 0] },
  }),
  daudi: () => {
    const pots = [[-1.05, 0, "#ffd23e", "#f5b81e"], [0, 0.35, "#e65aa0", "#c93a86"], [1.05, 0, "#fbf6ea", "#efe2c4"]] as const;
    return {
      parts: [
        { geometry: mergeGeometries(pots.map(([x, z]) => lathe([[0, 0], [0.27, 0], [0.4, 0.5], [0.46, 0.5], [0.47, 0.62], [0.4, 0.62], [0.38, 0.55], [0, 0.55]], 20).translate(x, 0, z))), material: clay },
        { geometry: mergeGeometries(pots.map(([x, z], i) => clump(0.42, i + 3, 26).translate(x, 0.8, z))), material: leafPaints().leafDark },
        flowers("mum", mergeGeometries(pots.map(([x, z, a, b], i) => patch(17, 0.5, 0.2, [a, b], [1.12, 1.24], i + 2, 0.9).translate(x, 0, z)))),
      ],
    };
  },
};

interface Shown {
  id: FindId;
  spot: Spot;
  group: THREE.Group;
  wings: { mesh: THREE.Mesh; side: number }[];
}

function solid(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** If the file doesn't come, the star over the spot still does, and so does the notebook. */
async function stand({ name, long, at = [0, 0, 0], turn = 0 }: Placed, group: THREE.Group): Promise<void> {
  try {
    const { geometry, material } = await model(name);
    const mesh = solid(geometry, material);
    mesh.scale.setScalar(long);
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    group.add(mesh);
  } catch {
    // nothing to show
  }
}

function spread({ picture, size, at }: Wings, group: THREE.Group): Shown["wings"] {
  const paint = new THREE.MeshStandardMaterial({ map: card(picture, 1), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
  return [1, -1].map((side) => {
    const mesh = solid(wingSheet(size), paint);
    mesh.position.set(...at);
    mesh.scale.z = side;
    group.add(mesh);
    return { mesh, side };
  });
}

/** Animals, flowers and places to eat, hidden along the road. */
export class Finds {
  readonly group = new THREE.Group();
  private readonly all: Shown[];
  private readonly stars: THREE.InstancedMesh;
  private readonly notebook: Notebook;

  constructor(ground: (x: number, z: number) => number, notebook: Notebook) {
    this.notebook = notebook;
    this.all = FINDS.map(({ id }) => {
      const spot = SPOTS[id];
      const group = new THREE.Group();
      group.position.set(spot.x, Math.max(ground(spot.x, spot.z), -0.6) + (spot.up ?? 0), spot.z);
      group.rotation.y = spot.turn ?? 0;
      group.scale.setScalar(spot.size);
      this.group.add(group);
      if (isEatery(id)) {
        group.add(eatery(id));
        return { id, spot, group, wings: [] };
      }
      const made = MAKE[id]();
      for (const { geometry, material } of made.parts ?? []) group.add(solid(geometry, material));
      for (const placed of made.models ?? []) void stand(placed, group);
      return { id, spot, group, wings: made.wings ? spread(made.wings, group) : [] };
    });
    this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3).scale(0.7, 1.2, 0.7), new THREE.MeshBasicMaterial({ color: "#ffe08a", fog: false }), FINDS.length);
    this.stars.frustumCulled = false;
    this.group.add(this.stars);
  }

  update(seconds: number, still: boolean, open: FindId | null): void {
    const now = still ? 0 : seconds;
    const m = new THREE.Matrix4();
    let stars = 0;
    for (const { id, spot, group, wings } of this.all) {
      for (const { mesh, side } of wings) mesh.rotation.x = -side * (0.7 + Math.sin(now * 3.2) * 0.55);
      // holds still while someone reads about it
      if (id === "kite" && open !== "kite") {
        const a = now * 0.35;
        group.position.x = spot.x + Math.cos(a) * 5;
        group.position.z = spot.z + Math.sin(a) * 3;
        group.rotation.set(0.28, -a - Math.PI / 2, 0, "YXZ"); // leaning into the turn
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
