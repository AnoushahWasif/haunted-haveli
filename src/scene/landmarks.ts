import * as THREE from "three";
import { archTrim, archWall, type Kit, lathe } from "./kit.ts";
import { wear } from "./surfaces.ts";
import { sign } from "./textures.ts";

// The places at either end of the road, small and simplified. Each stands on y = 0, facing +z.

const solid = (color: string, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...more });

export function landmarkPaints() {
  return {
    sandstone: wear(solid("#b4543c", { emissive: "#5a1f14", emissiveIntensity: 0.2 }), "sandstone", 3.4, 1, "#b85a42"),
    sandstoneDark: wear(solid("#8f3f2f", { emissive: "#3d140d", emissiveIntensity: 0.2 }), "sandstone", 3.4, 1, "#96483a"),
    marble: solid("#f3ede0", { roughness: 0.45, emissive: "#6b5f52", emissiveIntensity: 0.3 }),
    lit: new THREE.MeshBasicMaterial({ color: "#a8703c" }),
    cream: wear(solid("#dcc39a", { emissive: "#5a4424", emissiveIntensity: 0.15 }), "plaster", 4, 1, "#e6cfa6"),
    concrete: wear(solid("#d8d4cc", { emissive: "#4a4a52", emissiveIntensity: 0.15 }), "plaster", 4, 1, "#d8d4cc"),
    white: solid("#f4f4f2", { roughness: 0.5, emissive: "#66707f", emissiveIntensity: 0.35, side: THREE.DoubleSide }),
    gold: solid("#e0aa45", { metalness: 0.6, roughness: 0.35 }),
    court: wear(solid("#a9563f"), "terrace", 3, 1, "#d08a72"),
    pool: solid("#1d6470", { emissive: "#0c3a44", emissiveIntensity: 0.5, roughness: 0.05, metalness: 0.2 }),
    brick: wear(solid("#9a4a34", { emissive: "#2c0f08", emissiveIntensity: 0.2 }), "brick", 2.4),
    lawn: wear(solid("#3f6d42"), "grass", 4, 1, "#c9cfae"),
    dark: solid("#241a24"),
    roof: wear(solid("#7d5a48"), "terrace", 2.6),
    motorway: solid("#14663f", { emissive: "#0a3a22", emissiveIntensity: 0.5 }),
  };
}
export type Paints = ReturnType<typeof landmarkPaints>;

/** Mughal dome with the pinched neck and upturned lotus the Badshahi has. */
const onion = () =>
  lathe([[0.86, 0], [1.02, 0.18], [1.1, 0.5], [1.04, 0.86], [0.8, 1.2], [0.46, 1.44], [0.2, 1.56], [0.07, 1.66], [0.1, 1.76], [0.03, 1.86], [0, 2.15]], 28);

/** Small pillared kiosk with its own dome. */
function chhatri(kit: Kit, p: Paints, x: number, y: number, z: number, r: number, post: THREE.Material = p.marble): void {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    kit.add(new THREE.CylinderGeometry(r * 0.09, r * 0.09, r * 1.5, 5), post, x + Math.cos(a) * r * 0.8, y + r * 0.75, z + Math.sin(a) * r * 0.8);
  }
  kit.add(new THREE.CylinderGeometry(r * 1.2, r, r * 0.2, 16), post, x, y + r * 1.55, z);
  kit.add(onion().scale(r * 0.82, r * 0.78, r * 0.82), p.marble, x, y + r * 1.65, z);
}

/** Badshahi Masjid: prayer hall under three marble domes, walled court, four corner minarets. */
export function badshahi(kit: Kit, p: Paints): void {
  const W = 27; // across the court
  const D = 21;
  kit.box(W + 3, 1, D + 9, p.sandstoneDark, 0, 0.5, 4);
  kit.box(W, 0.1, D, p.court, 0, 1.05, 6);
  kit.box(3.4, 0.14, 3.4, p.marble, 0, 1.1, 7.5);
  kit.box(2.8, 0.16, 2.8, p.pool, 0, 1.12, 7.5);

  // prayer hall: one great arch, five smaller on each side
  kit.at(0, 1, -5.4, 0, () => {
    kit.box(23, 5.4, 6, p.sandstone, 0, 2.7, -3.2);
    kit.box(23, 5.2, 0.05, p.lit, 0, 2.6, -0.18);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (4.05 + i * 1.75);
        kit.add(archWall(1.75, 5.5, 1.2, 3.7, 0.5), p.sandstone, x, 0, -0.1);
        kit.add(archTrim(1.2, 3.7, 0.09, 0.08), p.marble, x, 0, 0.4);
        kit.box(1.5, 0.07, 0.06, p.marble, x, 4.6, 0.43);
        for (const s of [-1, 1]) kit.box(0.06, 4.4, 0.06, p.marble, x + s * 0.76, 2.4, 0.43);
      }
    }
    kit.add(archWall(6.4, 8.2, 3.9, 6.3, 0.9), p.sandstone, 0, 0, 0);
    kit.add(archTrim(3.9, 6.3, 0.24, 0.12), p.marble, 0, 0, 0.9);
    kit.box(6.2, 7.6, 2.6, p.sandstone, 0, 3.8, -1.7);
    kit.box(3.9, 6, 0.05, p.lit, 0, 3, -0.3);
    for (const s of [-1, 1]) {
      kit.box(0.1, 7.6, 0.08, p.marble, s * 2.85, 3.9, 0.94);
      kit.add(new THREE.CylinderGeometry(0.24, 0.3, 9, 8), p.sandstone, s * 3.2, 4.5, 0.5);
      chhatri(kit, p, s * 3.2, 9, 0.5, 0.42);
    }
    kit.box(5.8, 0.1, 0.08, p.marble, 0, 7.7, 0.94);
    // row of merlons along the roof
    for (let i = 0; i < 46; i++) {
      const x = -11.25 + i * 0.5;
      if (Math.abs(x) > 3.6) kit.box(0.3, 0.46, 0.16, p.marble, x, 5.75, 0.2);
    }
    for (let i = 0; i < 13; i++) kit.box(0.3, 0.46, 0.16, p.marble, -3 + i * 0.5, 8.4, 0.7);
    // the middle dome is the biggest
    for (const [x, r] of [[-7, 2.05], [0, 2.7], [7, 2.05]] as const) {
      kit.add(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 1.5, 28), p.sandstone, x, 6, -3.4);
      kit.add(new THREE.TorusGeometry(r * 0.88, 0.09, 6, 28), p.marble, x, 6.75, -3.4, Math.PI / 2);
      kit.add(onion().scale(r, r, r), p.marble, x, 6.75, -3.4);
      kit.add(lathe([[0.07, 0], [0.13, 0.16], [0.04, 0.32], [0.1, 0.5], [0, 0.95]], 8), p.gold, x, 6.75 + r * 2, -3.4);
    }
  });

  // arcaded walls round the court, low in front so it can be seen into
  for (const side of [-1, 1]) {
    kit.at(side * (W / 2), 1, 5.6, -side * (Math.PI / 2), () => {
      kit.box(D - 1, 2.2, 0.7, p.sandstone, 0, 1.1, -0.5);
      for (let i = 0; i < 12; i++) {
        const x = -9.2 + i * 1.68;
        kit.add(archWall(1.68, 2.3, 1.1, 1.75, 0.3), p.sandstone, x, 0, -0.14);
        kit.box(1.1, 1.7, 0.04, p.dark, x, 0.86, -0.13);
      }
      kit.box(D - 1, 0.12, 1, p.marble, 0, 2.32, -0.4);
    });
    kit.box(9.6, 1.3, 0.6, p.sandstone, side * 8.4, 1.65, 16.4);
    kit.box(9.6, 0.1, 0.8, p.marble, side * 8.4, 2.35, 16.4);
  }

  // gateway and its steps
  kit.at(0, 1, 16.2, 0, () => {
    kit.box(6.4, 4.2, 2, p.sandstone, 0, 2.1, -0.3);
    kit.add(archWall(6.4, 4.9, 2.1, 3.5, 0.4), p.sandstone, 0, 0, 0.7);
    kit.add(archTrim(2.1, 3.5, 0.15, 0.1), p.marble, 0, 0, 1.1);
    kit.box(2.1, 3.4, 0.05, p.lit, 0, 1.7, 0.74);
    kit.box(6.6, 0.14, 0.6, p.marble, 0, 4.9, 0.9);
    for (const s of [-1, 1]) {
      kit.box(1.1, 1.5, 0.08, p.marble, s * 2.2, 2.9, 1.1);
      kit.box(0.86, 1.2, 0.1, p.sandstoneDark, s * 2.2, 2.9, 1.12);
      chhatri(kit, p, s * 2.9, 4.9, 0.4, 0.5);
    }
    for (let i = 0; i < 6; i++) chhatri(kit, p, -1.75 + i * 0.7, 4.95, 0.7, 0.24);
    for (let i = 0; i < 6; i++) kit.box(7 - i * 0.35, 0.18, 0.5, p.sandstoneDark, 0, -0.95 + i * 0.18, 4 - i * 0.45);
  });

  // the four great minarets, in three stages, a marble kiosk on each
  for (const x of [-W / 2 - 0.4, W / 2 + 0.4]) {
    for (const z of [-7.6, 16.4]) {
      kit.at(x, 0, z, Math.PI / 8, () => {
        kit.add(new THREE.CylinderGeometry(1.5, 1.7, 2, 8), p.sandstoneDark, 0, 1, 0);
        let y = 2;
        for (const [low, high, h] of [[1.24, 1.1, 5.4], [1.08, 0.96, 4.6], [0.94, 0.84, 3.6]] as const) {
          kit.add(new THREE.CylinderGeometry(high, low, h, 8), p.sandstone, 0, y + h / 2, 0);
          y += h;
          kit.add(new THREE.CylinderGeometry(high * 1.45, high, 0.34, 8), p.marble, 0, y, 0);
          y += 0.1;
        }
        chhatri(kit, p, 0, y + 0.1, 0, 0.98);
      });
    }
  }
}

/** Minar-e-Pakistan: a tapering tower that rises out of opening petals. */
export function minarEPakistan(kit: Kit, p: Paints): void {
  for (const [r, y] of [[4.6, 0.2], [3.7, 0.6], [2.9, 1]] as const) kit.add(new THREE.CylinderGeometry(r, r, 0.4, 5), p.concrete, 0, y, 0);
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 10; i++) {
      kit.at(0, 1.1, 0, ((i + ring / 2) / 10) * Math.PI * 2, () => {
        const petal = new THREE.SphereGeometry(1, 10, 8).scale(0.42, 1.6 - ring * 0.45, 0.1);
        kit.add(petal, p.concrete, 0, 1.1 - ring * 0.2, 1.15 + ring * 0.65, 0.42 + ring * 0.24);
      });
    }
  }
  kit.add(lathe([[0.95, 0], [0.72, 3], [0.62, 9], [0.56, 14.4], [0.86, 14.8], [0.86, 15.1], [0.5, 15.2]], 20), p.concrete, 0, 1.2, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    kit.box(0.09, 12.4, 0.09, p.marble, Math.cos(a) * 0.68, 7.8, Math.sin(a) * 0.68);
  }
  kit.add(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), p.lit, 0, 16.7, 0);
  kit.add(new THREE.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), p.marble, 0, 17.2, 0);
  kit.add(new THREE.CylinderGeometry(0.02, 0.07, 1.5, 6), p.gold, 0, 18.5, 0);
}

/** Alamgiri Gate of Lahore Fort: two fluted round towers with a kiosk on each. */
export function alamgiriGate(kit: Kit, p: Paints): void {
  for (const s of [-1, 1]) {
    kit.at(s * 3.5, 0, 0, 0, () => {
      // the foot spreads into lotus petals
      kit.add(lathe([[2.5, 0], [2.2, 0.5], [1.9, 1.1], [1.8, 6.8], [2, 7], [2, 7.4]], 28), p.cream);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        kit.add(new THREE.CylinderGeometry(0.24, 0.3, 5.8, 7), p.cream, Math.cos(a) * 1.8, 3.9, Math.sin(a) * 1.8);
      }
      chhatri(kit, p, 0, 7.4, 0, 1.25, p.cream);
    });
    kit.box(8, 4.6, 1.4, p.brick, s * 9, 2.3, -0.6);
    for (let i = 0; i < 12; i++) kit.box(0.4, 0.5, 0.3, p.brick, s * (5.4 + i * 0.66), 4.85, -0.1);
  }
  kit.box(3.8, 6.6, 1.6, p.cream, 0, 3.3, -0.8);
  kit.add(archWall(3.9, 6.6, 2.3, 4.8, 0.4), p.cream, 0, 0, 0.1);
  kit.add(archTrim(2.3, 4.8, 0.16, 0.1), p.marble, 0, 0, 0.5);
  kit.box(2.3, 4.7, 0.05, p.lit, 0, 2.35, 0.12);
  for (let i = 0; i < 6; i++) kit.box(0.4, 0.5, 0.3, p.cream, -1.6 + i * 0.64, 6.85, 0.1);
}

/** Faisal Mosque: a folded white tent between four thin minarets. */
export function faisalMosque(kit: Kit, p: Paints): void {
  kit.box(24, 0.7, 20, p.concrete, 0, 0.35, 1);
  kit.box(9, 0.8, 5, p.white, 0, 0.5, 8);
  kit.box(3.6, 0.12, 2.6, p.pool, 6.6, 0.74, 8);
  // eight sloping faces: four big triangles, folded along the middle, meeting high up
  const top = 8.6;
  const R = 6.6;
  const faces: number[] = [];
  const at = (a: number, r: number, y: number) => [Math.cos(a) * r, y, Math.sin(a) * r] as const;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const left = at(a - Math.PI / 4 + 0.09, R, 0.7);
    const right = at(a + Math.PI / 4 - 0.09, R, 0.7);
    const fold = at(a, R * 0.62, 3.3);
    const peak = at(a, 0.35, top);
    faces.push(...left, ...fold, ...peak, ...fold, ...right, ...peak);
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(faces, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((faces.length / 3) * 2), 2));
  shell.computeVertexNormals();
  kit.add(shell, p.white);
  // warm light through the glass between the folds
  kit.add(new THREE.ConeGeometry(4.6, 5.6, 4), p.lit, 0, 3.4, 0);
  kit.add(new THREE.CylinderGeometry(0.03, 0.05, 1.1, 5), p.gold, 0, top + 0.5, 0);
  kit.add(new THREE.TorusGeometry(0.3, 0.06, 6, 16, Math.PI * 1.55), p.gold, 0, top + 1.25, 0, 0, 0, Math.PI * 0.72);
  for (const x of [-7.4, 7.4]) {
    for (const z of [-7, 7]) {
      kit.at(x, 0, z, Math.PI / 4, () => {
        kit.box(0.72, 13, 0.72, p.white, 0, 6.5, 0);
        kit.box(1.02, 0.28, 1.02, p.white, 0, 11.2, 0);
        kit.add(new THREE.ConeGeometry(0.52, 3.4, 4), p.white, 0, 14.6, 0, 0, Math.PI / 4);
        kit.add(new THREE.CylinderGeometry(0.02, 0.04, 0.8, 5), p.gold, 0, 16.6, 0);
      });
    }
  }
}

/** Toll plaza: a roof over five booths. The barriers move, so they're not part of it. */
export function tollPlaza(kit: Kit, p: Paints): void {
  for (const z of [-4.2, 0, 4.2]) {
    kit.box(3.4, 0.2, 0.7, p.concrete, 0, 0.12, z);
    kit.box(1.5, 1.5, 0.62, p.cream, 0, 0.95, z);
    kit.box(1.2, 0.55, 0.66, p.lit, 0, 1.25, z);
    kit.box(0.24, 4, 0.24, p.concrete, -1.3, 2, z);
    kit.box(0.24, 4, 0.24, p.concrete, 1.3, 2, z);
  }
  kit.box(4.6, 0.4, 10.6, p.motorway, 0, 4.1, 0);
  for (const z of [-3.6, -1.2, 1.2, 3.6]) kit.box(4.62, 0.42, 0.24, p.marble, 0, 4.1, z);
  kit.box(4.7, 0.12, 10.7, p.lit, 0, 3.86, 0);
  const board = new THREE.MeshBasicMaterial({ map: sign("ٹول پلازہ", "#14663f", "#ffffff") });
  kit.add(new THREE.PlaneGeometry(4.4, 1.1), board, 0, 4.95, 5.36);
  kit.box(4.6, 1.2, 0.1, p.dark, 0, 4.95, 5.28);
}

/** Green motorway sign over the road, facing the drivers. */
export function gantry(kit: Kit, p: Paints, text: string): void {
  for (const z of [-3.6, 3.6]) kit.box(0.2, 5.4, 0.2, p.concrete, 0, 2.7, z);
  kit.box(0.2, 0.2, 7.4, p.concrete, 0, 5.2, 0);
  const board = new THREE.MeshBasicMaterial({ map: sign(text, "#14663f", "#ffffff") });
  kit.add(new THREE.PlaneGeometry(4.8, 1.2), board, 0.2, 5.9, 0.4, 0, 0.5);
}
