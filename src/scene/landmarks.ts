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
    blush: wear(solid("#c9a58e", { emissive: "#4a3226", emissiveIntensity: 0.15 }), "plaster", 4, 1, "#d2ab94"),
    polished: solid("#c9ccd2", { roughness: 0.22, metalness: 0.1 }),
    lamp: new THREE.MeshBasicMaterial({ color: "#ffd9a0" }),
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
