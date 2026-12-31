import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { House } from "../plan.ts";
import { lathe } from "./kit.ts";
import { seeded } from "./textures.ts";

// What ghosts leave behind. A night has over a thousand boxes, so one drawn thing stands for
// several real ones. The page says how many.
export const EACH = { box: 25, hole: 40, lock: 50 } as const;
const MOST = { box: 60, hole: 34, lock: 34 } as const;

export const shownOf = (count: number, each: number, most: number): number =>
  Math.min(Math.ceil(count / each), most);

export function painted(geometry: THREE.BufferGeometry, colour: string): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute("uv");
  const c = new THREE.Color(colour);
  const n = g.getAttribute("position").count;
  const colours = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colours.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return g;
}

export function many(parts: THREE.BufferGeometry[], most: number, glow = 0): THREE.InstancedMesh {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  if (glow) {
    material.emissive.set("#7a2fb0");
    material.emissiveIntensity = glow;
  }
  const mesh = new THREE.InstancedMesh(mergeGeometries(parts), material, most);
  mesh.count = 0;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

export class LeftBehind {
  readonly group = new THREE.Group();
  private readonly boxes: THREE.InstancedMesh;
  private readonly holes: THREE.InstancedMesh;
  private readonly locks: THREE.InstancedMesh;

  constructor() {
    const random = seeded(11);
    const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, turn: number, size = 1) => {
      const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0));
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), spin, new THREE.Vector3(size, size, size)));
    };

    this.boxes = many(
      [
        painted(new THREE.BoxGeometry(0.72, 0.5, 0.58).translate(0, 0.25, 0), "#6b2f86"),
        painted(new THREE.BoxGeometry(0.78, 0.1, 0.64).translate(0, 0.53, 0), "#e0aa45"),
        painted(new THREE.BoxGeometry(0.1, 0.52, 0.61).translate(0, 0.25, 0), "#e0aa45"),
        painted(new THREE.BoxGeometry(0.16, 0.16, 0.06).translate(0, 0.4, 0.32), "#2a1238"),
      ],
      MOST.box,
      0.35,
    );
    const floor: [number, number, number][] = [];
    const above: [number, number, number][] = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 4; col++) {
        const x = 3.9 + col * 0.93;
        const z = -0.7 + row * 0.86;
        floor.push([x, 0.06, z]);
        if (col < 3 && row < 7) above.push([x + 0.46, 0.65, z + 0.43]);
      }
    }
    const shuffle = <T>(list: T[]) => list.map((v) => ({ v, k: random() })).sort((a, b) => a.k - b.k).map(({ v }) => v);
    const spots = [...shuffle(floor), ...shuffle(above)];
    for (let i = 0; i < MOST.box; i++) {
      const [x, y, z] = spots[i % spots.length] ?? [4, 0, 0];
      const again = i >= spots.length ? 0.6 : 0;
      place(this.boxes, i, x, y + again * 2, z, random() * 0.7 - 0.35);
    }

    this.holes = many(
      [
        painted(new THREE.CylinderGeometry(0.62, 0.5, 0.08, 12).translate(0, 0.04, 0), "#140b12"),
        painted(new THREE.TorusGeometry(0.62, 0.13, 6, 14).rotateX(Math.PI / 2).translate(0, 0.05, 0), "#7a5136"),
        painted(new THREE.ConeGeometry(0.52, 0.55, 8).translate(0.95, 0.26, 0.1), "#7a5136"),
      ],
      MOST.hole,
    );
    const beds: [number, number][] = [];
    for (let row = 0; row < 9; row++) for (let col = 0; col < 4; col++) beds.push([13.9 + col * 1.85, -3.6 + row * 1.35]);
    shuffle(beds.filter(([x, z]) => !(x > 18.6 && (z > 4.6 || z < -1)))).slice(0, MOST.hole).forEach(([x, z], i) => {
      place(this.holes, i, x + random() * 0.4, 0.05, z + random() * 0.3, random() * 6, 0.72 + random() * 0.2);
    });

    this.locks = many(
      [
        painted(new THREE.BoxGeometry(0.4, 0.34, 0.14), "#e0aa45"),
        painted(new THREE.TorusGeometry(0.13, 0.04, 6, 12, Math.PI).translate(0, 0.17, 0), "#c5ccd6"),
        painted(lathe([[0, 0], [0.05, 0]], 8).rotateX(Math.PI / 2).translate(0, 0, 0.075), "#1c1130"),
      ],
      MOST.lock,
    );
    for (let i = 0; i < MOST.lock; i++) {
      place(this.locks, i, 0.6 + (i % 17) * 0.64, i < 17 ? 1.62 : 1.12, 10.36, random() * 0.3 - 0.15, 0.92);
    }
    this.group.add(this.boxes, this.holes, this.locks);
  }

  update(house: House): void {
    this.boxes.count = shownOf(house.boxes, EACH.box, MOST.box);
    this.holes.count = shownOf(house.holes, EACH.hole, MOST.hole);
    this.locks.count = shownOf(house.locks, EACH.lock, MOST.lock);
  }
}
