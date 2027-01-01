import * as THREE from "three";
import type { Notebook } from "../finds.ts";
import { type Heading, HEADINGS, TOLL_AT, type Toll, type Vehicle } from "../road.ts";
import { clump, leafPaints, pineTree } from "./leaves.ts";
import { newCity, oldCity } from "./city.ts";
import { Finds, SPOTS } from "./finds.ts";
import { Kit, lathe } from "./kit.ts";
import { alamgiriGate, gantry, landmarkPaints, minarEPakistan, type Paints, tollPlaza } from "./landmarks.ts";
import { many, painted } from "./left.ts";
import { model, type ModelName } from "./models.ts";
import { badshahi, faisalMosque } from "./mosques.ts";
import { wear } from "./surfaces.ts";
import { seeded } from "./textures.ts";

/** Lahore on the left, Islamabad on the right. Three hundred odd kilometres, squeezed. */
const ROUTE = new THREE.CatmullRomCurve3(
  [[-52, 17], [-38, 19], [-22, 17.5], [-9, 14.5], [4, 15], [16, 17], [28, 13.5], [39, 13], [52, 11]].map(([x = 0, z = 0]) => new THREE.Vector3(x, 0, z)),
);
const HALF = 2.7;
/** Pakistan drives on the left: out of Lahore on the far side, home on the near one. */
const LANE = 1.35;
const RIVER_X = 9.5;
const MOST = 90;
const MOSQUE = { x: 42, z: -9 };

/** Fields and hills rise towards the Margallas. */
function ground(x: number, z: number): number {
  const north = THREE.MathUtils.smoothstep(x, 12, 60);
  const behind = THREE.MathUtils.smoothstep(-z, -4, 34);
  const bumps = Math.sin(x * 0.42 + z * 0.13) * 0.5 + Math.sin(x * 0.17 - z * 0.36) * 0.5;
  const ridge = Math.max(0, Math.sin(x * 0.21 + 1.4) * 0.3 + Math.sin(x * 0.57) * 0.22 + 0.75);
  const river = Math.exp(-(((x - RIVER_X - Math.sin(z * 0.09) * 2.4) / 2.6) ** 2));
  const wild = north * behind * (7.5 + 9 * ridge) + bumps * 0.25 * north - river * 1.5 - 0.35;
  // level ground for Faisal Mosque, at the foot of the hills
  const near = THREE.MathUtils.smoothstep(Math.hypot((x - MOSQUE.x) / 1.15, z - MOSQUE.z), 13, 21);
  return THREE.MathUtils.lerp(0, wild, near);
}

function land(): THREE.Mesh {
  const wide = 190;
  const deep = 132;
  const g = new THREE.PlaneGeometry(wide, deep, 190, 132).rotateX(-Math.PI / 2).translate(0, 0, 12);
  const at = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  const colours = new Float32Array(at.count * 3);
  const c = new THREE.Color();
  const random = seeded(5);
  // Punjab in late October: rice stubble, turned earth and some green, in uneven plots
  const plots = Array.from({ length: 150 }, () => ({
    x: (random() - 0.5) * wide, z: 12 + (random() - 0.5) * deep, turn: random() * 0.5,
    colour: new THREE.Color(["#8d8f5c", "#a08f62", "#7c8a55", "#8a7656", "#93955f"][Math.floor(random() * 5)]),
  }));
  const hills = new THREE.Color("#55694a");
  const bank = new THREE.Color("#8f7f66");
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    const y = ground(x, z);
    at.setY(i, y);
    uv.setXY(i, x, z);
    let near = Infinity;
    for (const p of plots) {
      const far = Math.max(Math.abs(x - p.x + (z - p.z) * p.turn), Math.abs(z - p.z) * 1.3);
      if (far < near) {
        near = far;
        c.copy(p.colour);
      }
    }
    if (y > 0.6) c.lerp(hills, Math.min((y - 0.6) / 2.5, 1));
    if (y < -0.8) c.lerp(bank, Math.min((-0.8 - y) * 2, 1));
    c.multiplyScalar(2.1 + random() * 0.3); // the photo on top darkens it again
    colours.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, wear(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), "grass", 5, 1.2));
  mesh.receiveShadow = true;
  return mesh;
}

/** A strip that follows the route, from `a` to `b` across it. */
function strip(a: number, b: number, y: number, colour: string, dashes = false): THREE.Mesh {
  const steps = 260;
  const at: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  const long = ROUTE.getLength();
  for (let i = 0; i <= steps; i++) {
    const p = ROUTE.getPointAt(i / steps);
    const d = ROUTE.getTangentAt(i / steps);
    for (const side of [a, b]) {
      at.push(p.x - d.z * side, y, p.z + d.x * side);
      uv.push((i / steps) * long, side);
    }
    if (i < steps && !(dashes && i % 3)) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.95, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}

/** A bus for websites, a painted truck for email, a Qingqi for the rest, and where on the roof its ghost sits. */
const BODIES: Record<Heading, { name: ModelName; long: number; seat: [x: number, y: number] }> = {
  web: { name: "bus", long: 3.5, seat: [-0.3, 1.24] },
  mail: { name: "truck", long: 2.9, seat: [-0.62, 1.98] },
  other: { name: "qingqi", long: 2.6, seat: [-0.35, 1.7] },
};

/** The ghost who sent it, holding on to the roof. */
function rider([x, y]: [number, number]): THREE.BufferGeometry[] {
  return [
    painted(lathe([[0.42, 0], [0.38, 0.4], [0.32, 0.8], [0.16, 1.06], [0, 1.12]], 12).translate(x, y, 0), "#d9c4ff"),
    ...[-0.13, 0.13].map((z) => painted(new THREE.SphereGeometry(0.07, 6, 5).translate(x + 0.29, y + 0.76, z), "#1c1130")),
  ];
}

export class Road {
  readonly scene = new THREE.Scene();
  readonly finds: Finds;
  private readonly ghosts = {} as Record<Heading, THREE.InstancedMesh>;
  private readonly fleet: Partial<Record<Heading, THREE.InstancedMesh>> = {};
  private readonly lamps: THREE.InstancedMesh;
  private readonly barriers: THREE.Mesh[] = [];
  private toll: Toll = "open";
  private readonly river: THREE.MeshStandardMaterial;

  constructor(notebook: Notebook) {
    this.scene.add(land(), ...lights());
    this.scene.add(
      strip(-HALF - 0.35, HALF + 0.35, 0.03, "#8d8378"),
      this.tarmac(),
      strip(-0.16, 0.16, 0.1, "#4f7a45"),
      strip(-LANE - 0.04, -LANE + 0.04, 0.09, "#f4ecd8", true),
      strip(LANE - 0.04, LANE + 0.04, 0.09, "#f4ecd8", true),
    );
    this.river = new THREE.MeshStandardMaterial({ color: "#27424a", roughness: 0.42 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(9, 132).rotateX(-Math.PI / 2), this.river);
    water.position.set(RIVER_X, -1.12, 12);
    this.scene.add(water, this.places());

    for (const to of HEADINGS) {
      this.ghosts[to] = many(rider(BODIES[to].seat), MOST);
      this.scene.add(this.ghosts[to]);
      void this.drive(to);
    }
    this.lamps = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#ffcf87", transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }),
      MOST * 3,
    );
    this.lamps.frustumCulled = false;
    this.scene.add(this.lamps);
    this.booths();
    this.finds = new Finds(ground, notebook);
    this.scene.add(this.finds.group);
  }

  /** Puts the vehicle under its ghosts when it has loaded. Until then they float along by themselves. */
  private async drive(to: Heading): Promise<void> {
    const { name, long } = BODIES[to];
    try {
      const { geometry, material } = await model(name);
      const body = new THREE.InstancedMesh(geometry.clone().translate(-0.5, 0, 0).scale(long, long, long), material, MOST);
      body.instanceMatrix = this.ghosts[to].instanceMatrix;
      body.count = this.ghosts[to].count;
      body.castShadow = body.receiveShadow = true;
      body.frustumCulled = false;
      this.fleet[to] = body;
      this.scene.add(body);
    } catch {
      // the ghosts are the count, so nothing is lost
    }
  }

  private places(): THREE.Group {
    const kit = new Kit();
    const p = landmarkPaints();
    kit.at(-35, 0, -12, 0.16, () => badshahi(kit, p));
    kit.at(-60, 0, -11, 0.2, () => {
      kit.add(new THREE.CylinderGeometry(9, 9, 0.3, 40), p.lawn, 0, 0, 0);
      minarEPakistan(kit, p);
    });
    kit.at(-9.5, 0, -8, -0.3, () => alamgiriGate(kit, p));
    kit.at(MOSQUE.x, 0, MOSQUE.z, -0.2, () => faisalMosque(kit, p));
    oldCity(kit, p);
    newCity(kit, p);
    this.trees(kit);
    this.bridge(kit, p);
    const facing = (along: number, build: () => void) => {
      const at = ROUTE.getPointAt(along);
      const d = ROUTE.getTangentAt(along);
      kit.at(at.x, 0, at.z, -Math.atan2(d.z, d.x), build);
    };
    facing(TOLL_AT, () => tollPlaza(kit, p));
    facing(0.24, () => gantry(kit, p, "اسلام آباد"));
    facing(0.8, () => gantry(kit, p, "خوش آمدید"));
    return kit.finish();
  }

  private trees(kit: Kit): void {
    const random = seeded(77);
    const trunk = wear(new THREE.MeshStandardMaterial({ color: "#5a3b26", roughness: 1 }), "wood", 0.6, 1.5, "#7d6350");
    const { leaf, leafDark, pine } = leafPaints();
    for (let i = 0; i < 300; i++) {
      const x = -80 + random() * 160;
      const z = -34 + random() * 66;
      const y = ground(x, z);
      const near = ROUTE.points.some((q) => Math.abs(q.x - x) < 8 && Math.abs(q.z - z) < 6);
      const built = (x < -18 && z > -32 && z < 8) || (Math.abs(x + 9.5) < 14 && z < 0 && z > -12) || (Math.abs(x - MOSQUE.x) < 16 && Math.abs(z - MOSQUE.z) < 14) || z > 20;
      // nothing between the camera and something worth finding
      const hides = Object.values(SPOTS).some((s) => Math.abs(s.x - x) < 4 && z - s.z > -2.5 && z - s.z < 9);
      if (near || built || hides || y < -0.8) continue;
      const k = 0.7 + random() * 0.7;
      if (y > 1.5) {
        kit.add(pineTree(4 * k, i), pine, x, y, z);
        kit.add(new THREE.CylinderGeometry(0.04, 0.13 * k, 3.4 * k, 5), trunk, x, y + 1.7 * k, z);
      } else {
        kit.add(new THREE.CylinderGeometry(0.08 * k, 0.16 * k, 1.6 * k, 6), trunk, x, y + 0.7 * k, z);
        for (const [dx, up, dz, r] of [[0, 2.2, 0, 1], [0.6, 1.7, 0.25, 0.7], [-0.55, 1.8, -0.3, 0.75]] as const) {
          kit.add(clump(r * k, i + Math.round(r * 100), 18), i % 3 ? leaf : leafDark, x + dx * k, y + up * k, z + dz * k);
        }
      }
    }
  }

  private bridge(kit: Kit, p: Paints): void {
    for (let i = 0; i <= 8; i++) {
      const along = 0.545 + i * 0.014;
      const at = ROUTE.getPointAt(along);
      const d = ROUTE.getTangentAt(along);
      kit.at(at.x, 0, at.z, -Math.atan2(d.z, d.x), () => {
        for (const s of [-1, 1]) {
          kit.box(0.16, 0.7, 0.16, p.concrete, 0, 0.35, s * (HALF + 0.3));
          kit.box(1.55, 0.1, 0.1, p.concrete, 0, 0.66, s * (HALF + 0.3));
        }
        if (i % 2) kit.box(0.5, 1.8, 5, p.concrete, 0, -0.9, 0);
      });
    }
  }

  private booths(): void {
    const at = ROUTE.getPointAt(TOLL_AT);
    const d = ROUTE.getTangentAt(TOLL_AT);
    const spot = new THREE.Group();
    spot.position.copy(at);
    spot.rotation.y = -Math.atan2(d.z, d.x);
    const arm = new THREE.BoxGeometry(0.14, 0.14, 2.9).translate(0, 0, -1.45);
    const barrier = new THREE.Mesh(arm, new THREE.MeshStandardMaterial({ color: "#e8443a", emissive: "#a01c14", emissiveIntensity: 0.8 }));
    barrier.position.set(-1.7, 1.1, -0.4);
    this.barriers.push(barrier);
    spot.add(barrier);
    this.scene.add(spot);
  }

  private tarmac(): THREE.Mesh {
    const road = strip(-HALF, HALF, 0.06, "#35323f");
    wear(road.material as THREE.MeshStandardMaterial, "asphalt", 3, 0.7, "#6b6a70");
    return road;
  }

  setToll(toll: Toll): void {
    this.toll = toll;
  }

  update(here: readonly Vehicle[], seconds: number, still: boolean): void {
    const count: Record<Heading, number> = { web: 0, mail: 0, other: 0 };
    let lit = 0;
    const m = new THREE.Matrix4();
    const spin = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    for (const { trip, to, along, back } of here) {
      const i = count[to];
      if (i >= MOST) continue;
      count[to]++;
      const at = ROUTE.getPointAt(along);
      const d = ROUTE.getTangentAt(along);
      const way = back ? 1 : -1;
      // a queue forms by weaving a little, so no two sit in the same place
      const side = way * (LANE + ((trip % 3) - 1) * 0.42);
      const bounce = still ? 0 : Math.abs(Math.sin(seconds * 7 + trip)) * 0.05;
      const place = new THREE.Vector3(at.x - d.z * side, 0.08 + bounce, at.z + d.x * side);
      spin.setFromAxisAngle(up, -Math.atan2(d.z, d.x) + (back ? Math.PI : 0));
      this.ghosts[to].setMatrixAt(i, m.compose(place, spin, one));
      place.set(place.x - way * d.x * 2.6, 0.13, place.z - way * d.z * 2.6);
      this.lamps.setMatrixAt(lit++, m.compose(place, spin, one));
    }
    for (const to of HEADINGS) {
      this.ghosts[to].count = count[to];
      this.ghosts[to].instanceMatrix.needsUpdate = true;
      const body = this.fleet[to];
      if (body) body.count = count[to];
    }
    this.lamps.count = lit;
    this.lamps.instanceMatrix.needsUpdate = true;
    const lift = this.toll === "shut" ? 0 : this.toll === "mail" ? 0.35 : 1.25;
    for (const barrier of this.barriers) {
      barrier.rotation.x = still ? lift : THREE.MathUtils.lerp(barrier.rotation.x, lift, 0.12);
    }
  }
}

function lights(): THREE.Light[] {
  const moon = new THREE.DirectionalLight("#c2d0f2", 2);
  moon.position.set(-24, 46, 40);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -72, right: 72, top: 46, bottom: -46, near: 5, far: 140 });
  moon.shadow.bias = -0.002;
  moon.shadow.normalBias = 0.2;
  const glow = (x: number, y: number, z: number, power: number, reach: number, colour = "#ffa862") => {
    const light = new THREE.PointLight(colour, power, reach, 1.6);
    light.position.set(x, y, z);
    return light;
  };
  return [
    new THREE.HemisphereLight("#7a8cb4", "#40342a", 1.15),
    moon,
    glow(-35, 11, -6, 210, 36),
    glow(-60, 6, -4, 90, 24),
    glow(-9.5, 6, 0, 90, 20),
    glow(-8, 5, 21, 60, 16, "#ffe0a8"),
    glow(MOSQUE.x, 10, 6, 130, 34, "#fff0d4"),
  ];
}
