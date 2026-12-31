import * as THREE from "three";
import type { Kit } from "./kit.ts";
import type { Paints } from "./landmarks.ts";
import { seeded, windows } from "./textures.ts";

const FLOOR = 0.75;

/** Walls with windows in them. The picture is four floors high. */
function front(wall: string, modern: boolean, seed: number): THREE.MeshStandardMaterial {
  const [map, emissiveMap] = [false, true].map((night) => {
    const t = windows(wall, modern, seed, night);
    t.repeat.setScalar(1 / (FLOOR * 4));
    return t;
  });
  return new THREE.MeshStandardMaterial({ map: map ?? null, emissiveMap: emissiveMap ?? null, emissive: "#ffffff", emissiveIntensity: 0.9, roughness: modern ? 0.4 : 0.95 });
}

const tank = (kit: Kit, colour: THREE.Material, x: number, y: number, z: number) => {
  kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 12), colour, x, y + 0.17, z);
  kit.add(new THREE.CylinderGeometry(0.07, 0.19, 0.08, 12), colour, x, y + 0.38, z);
};

/** Flat roofs round the haveli, where the road begins. */
export function oldCity(kit: Kit, p: Paints): void {
  const random = seeded(1849);
  const walls = [front("#8a4a36", false, 3), front("#c39a68", false, 11), front("#7f9a98", false, 23), front("#b07a58", false, 31)];
  const wood = new THREE.MeshStandardMaterial({ color: "#4a2918", roughness: 0.8 });
  const blue = new THREE.MeshStandardMaterial({ color: "#2f6f9f", roughness: 0.45 });
  for (let i = 0; i < 46; i++) {
    const x = -71 + (i % 23) * 2.9 + random();
    const z = i < 23 ? 25.5 + random() * 2 : 30 + random() * 2;
    const h = FLOOR * (2 + Math.floor(random() * 4));
    const wall = walls[Math.floor(random() * walls.length)] ?? p.brick;
    kit.at(x, 0, z, random() * 0.2, () => {
      kit.box(2.4, h, 2.4, wall, 0, h / 2, 0);
      kit.box(2.44, 0.06, 2.44, p.roof, 0, h, 0);
      for (const s of [-1, 1]) {
        kit.box(2.5, 0.24, 0.08, p.cream, 0, h + 0.12, s * 1.21);
        kit.box(0.08, 0.24, 2.5, p.cream, s * 1.21, h + 0.12, 0);
      }
      // stair room, tank and a closed balcony, on some
      if (random() < 0.7) kit.box(0.9, 0.62, 0.8, wall, 0.5, h + 0.3, -0.5);
      if (random() < 0.7) tank(kit, blue, -0.55, h, -0.4 + random() * 0.7);
      if (h > 2) {
        const y = FLOOR * (1.45 + Math.floor(random() * 2));
        for (const s of [-1, 1]) {
          kit.box(0.72, 0.5, 0.3, wood, -0.3, y, s * 1.33);
          kit.box(0.5, 0.24, 0.02, p.lit, -0.3, y + 0.06, s * 1.49);
          kit.box(0.86, 0.06, 0.42, wood, -0.3, y + 0.28, s * 1.36);
        }
      }
    });
  }
}

/** Blocks of Blue Area behind the far end. */
export function newCity(kit: Kit, p: Paints): void {
  const random = seeded(1967);
  const walls = [front("#b9bcc0", true, 5), front("#8c949e", true, 17), front("#cfc6b6", true, 29)];
  const steel = new THREE.MeshStandardMaterial({ color: "#6d747e", roughness: 0.5, metalness: 0.4 });
  for (let i = 0; i < 12; i++) {
    const x = 34 + (i % 6) * 5 + random();
    const z = i < 6 ? 22 + random() * 2 : 28 + random();
    const floors = 3 + Math.floor(random() * 5);
    const h = FLOOR * floors;
    const wall = walls[i % walls.length] ?? p.concrete;
    kit.at(x, 0, z, 0, () => {
      kit.box(3.2, h, 2.8, wall, 0, h / 2, 0);
      for (let f = 1; f <= floors; f++) kit.box(3.34, 0.07, 2.94, p.concrete, 0, f * FLOOR, 0);
      for (const dx of [-1.6, -0.55, 0.55, 1.6]) for (const s of [-1, 1]) kit.box(0.09, h, 0.09, p.concrete, dx, h / 2, s * 1.42);
      kit.box(1.1, 0.5, 1, p.concrete, -0.7, h + 0.25, 0);
      for (const dx of [0.4, 1]) kit.box(0.4, 0.3, 0.4, steel, dx, h + 0.16, 0.5);
      kit.add(new THREE.CylinderGeometry(0.02, 0.03, 1.1, 5), steel, -0.7, h + 1, 0);
    });
  }
}
