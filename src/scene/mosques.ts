import * as THREE from "three";
import { archTrim, archWall, type Kit, lathe, scaleUv } from "./kit.ts";
import type { Paints } from "./landmarks.ts";
import { battlements, gable, inlay, lampGlow, marbleBlocks, roofTiles, rungs, stonePanel } from "./textures.ts";

// The two great mosques, built by looking at photographs. Smaller and simpler than the real ones.
// Both stand on y = 0, facing +z.

const glowing = (map: THREE.Texture, color = "#ffffff") => new THREE.MeshBasicMaterial({ map, color });
const own = (map: THREE.Texture, light: number, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: light, ...more });
const edged = (stone: string, edge: string) => own(battlements(stone, edge), 0.18, { alphaTest: 0.5, side: THREE.DoubleSide });

export function mosquePaints() {
  return {
    dome: own(marbleBlocks(), 0.16, { roughness: 0.7, color: "#dccfb2" }),
    cap: new THREE.MeshStandardMaterial({ color: "#d8c8a6", roughness: 0.7, emissive: "#5c4f38", emissiveIntensity: 0.3 }),
    brass: new THREE.MeshStandardMaterial({ color: "#b98a3a", metalness: 0.75, roughness: 0.35, emissive: "#3a2708", emissiveIntensity: 0.5 }),
    vine: own(inlay(), 0.22),
    panel: own(stonePanel(), 0.18),
    edge: edged("#a04a34", "#f0dfc4"),
    edgePale: edged("#c9a58e", "#ead3bf"),
    glow: glowing(lampGlow()),
  };
}
type More = ReturnType<typeof mosquePaints>;
let shared: More | undefined;
const paints = (): More => (shared ??= mosquePaints());

/** Round post or tower whose stone keeps its size. */
const barrel = (top: number, bottom: number, h: number, sides: number) =>
  scaleUv(new THREE.CylinderGeometry(top, bottom, h, sides), Math.PI * 2 * bottom, h);

/** Almost a full ball on a short drum, with a ribbed cap and a brass spike. `r` is the widest part. */
export function dome(kit: Kit, x: number, y: number, z: number, r: number): void {
  const p = paints();
  const ball: [number, number][] = [[0.86, 0], [0.86, 0.42], [0.9, 0.44], [0.9, 0.5]];
  for (let a = -28; a <= 66; a += 5) ball.push([Math.cos((a * Math.PI) / 180), 0.97 + Math.sin((a * Math.PI) / 180)]);
  const body = scaleUv(lathe(ball, 48), 4, 2);
  kit.add(body.scale(r, r, r), p.dome, x, y, z);

  const cap = lathe([[0.6, 1.74], [0.66, 1.78], [0.62, 1.83], [0.46, 1.92], [0.3, 2.03], [0.17, 2.16], [0.08, 2.27], [0, 2.3]], 96);
  const at = cap.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i));
    const ribs = 0.93 + 0.11 * Math.abs(Math.sin(a * 12));
    at.setXYZ(i, at.getX(i) * ribs, at.getY(i), at.getZ(i) * ribs);
  }
  cap.computeVertexNormals();
  kit.add(cap.scale(r, r, r), p.cap, x, y, z);
  const spike = lathe([[0.05, 0], [0.08, 0.05], [0.03, 0.1], [0.1, 0.17], [0.11, 0.23], [0.03, 0.31], [0.06, 0.38], [0.02, 0.43], [0.055, 0.49], [0.02, 0.55], [0.035, 0.62], [0, 0.86]], 12);
  kit.add(spike.scale(r, r, r), p.brass, x, y + r * 2.27, z);
}

/** Open kiosk on top of a tower: arches, a wide eave, a small marble dome. */
function kiosk(kit: Kit, p: Paints, x: number, y: number, z: number, r: number): void {
  const more = paints();
  kit.add(barrel(r * 1.32, r * 0.9, r * 0.55, 8), p.sandstone, x, y + r * 0.27, z);
  kit.add(barrel(r * 1.36, r * 1.36, r * 0.14, 8), p.sandstoneDark, x, y + r * 0.6, z);
  const arch = archWall(r * 0.72, r * 1.4, r * 0.5, r * 1.12, r * 0.1);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    kit.add(arch, p.sandstone, x + Math.sin(a) * r * 0.86, y + r * 0.66, z + Math.cos(a) * r * 0.86, 0, a);
  }
  kit.add(barrel(r * 0.96, r * 1.42, r * 0.2, 8), p.sandstoneDark, x, y + r * 2.14, z);
  kit.add(barrel(r * 0.88, r * 0.88, r * 0.2, 16), p.sandstone, x, y + r * 2.3, z);
  const top = lathe([[0.86, 0], [0.92, 0.2], [0.86, 0.5], [0.66, 0.78], [0.36, 0.98], [0.1, 1.1], [0, 1.14]], 20);
  kit.add(scaleUv(top, 2, 1).scale(r, r, r), more.dome, x, y + r * 2.38, z);
  kit.add(lathe([[0.06, 0], [0.12, 0.12], [0.03, 0.22], [0.07, 0.32], [0, 0.62]], 8).scale(r, r, r), more.brass, x, y + r * 3.46, z);
}

/** Eight-sided tower with a kiosk. */
function tower(kit: Kit, p: Paints, x: number, z: number, r: number, h: number): void {
  kit.at(x, 0, z, Math.PI / 8, () => {
    kit.add(barrel(r * 1.16, r * 1.22, 0.5, 8), p.sandstoneDark, 0, 0.25, 0);
    kit.add(barrel(r * 0.94, r, h, 8), p.sandstone, 0, h / 2, 0);
    for (const y of [0.34, 0.66, 0.97]) kit.add(barrel(r * 1.06, r * 1.06, 0.12, 8), p.sandstoneDark, 0, h * y, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      kit.add(new THREE.CylinderGeometry(0.025, 0.025, h, 4), paints().cap, Math.cos(a) * r * 0.985, h / 2, Math.sin(a) * r * 0.985);
    }
    kiosk(kit, p, 0, h, 0, r * 0.95);
  });
}

/** Battlements along x. Two cards, so they look solid from above. */
function kangura(kit: Kit, long: number, high: number, paint: THREE.Material, x: number, y: number, z: number, turn = 0): void {
  kit.at(x, y, z, turn, () => {
    for (const d of [-0.06, 0.06]) kit.add(scaleUv(new THREE.PlaneGeometry(long, high), Math.round(long / (high * 1.9)), 1), paint, 0, high / 2, d);
  });
}

/** An arch you can see into. */
function opening(kit: Kit, w: number, h: number, x: number, y: number, z: number): void {
  kit.add(new THREE.PlaneGeometry(w, h), paints().glow, x, y + h / 2, z);
}

/** Badshahi Masjid, Lahore: prayer hall under three marble domes, walled court, gatehouse, four great minarets. */
export function badshahi(kit: Kit, p: Paints): void {
  const more = paints();
  const W = 27; // across the court
  const D = 21;
  kit.box(W + 3, 1, D + 9, p.sandstoneDark, 0, 0.5, 4);
  kit.box(W, 0.1, D, p.court, 0, 1.05, 6);
  kit.box(4, 0.16, 4, p.marble, 0, 1.1, 7.5);
  kit.box(3.3, 0.18, 3.3, p.pool, 0, 1.12, 7.5);

  // prayer hall: one great arch, five smaller on each side
  kit.at(0, 1, -5.4, 0, () => {
    const eave = 5;
    kit.box(22, 0.22, 7.4, p.marble, 0, 0.05, -2.8);
    kit.box(21, eave, 5.4, p.sandstone, 0, eave / 2, -3.9);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (3.72 + i * 1.5);
        kit.add(archWall(1.5, eave, 1.04, 2.75, 0.5), p.sandstone, x, 0, -0.1);
        kit.add(archTrim(1.04, 2.75, 0.07, 0.06), more.cap, x, 0, 0.4);
        opening(kit, 1.1, 2.8, x, 0, -0.06);
        kit.add(new THREE.PlaneGeometry(1.26, 0.56), more.panel, x, 3.45, 0.42);
        kit.add(new THREE.PlaneGeometry(1.26, 0.46), more.panel, x, 4.25, 0.42);
        kit.box(0.05, eave - 0.3, 0.05, more.cap, x + 0.75, eave / 2, 0.42);
      }
      kit.box(7.5, 0.1, 0.16, p.sandstoneDark, side * 6.72, eave - 0.05, 0.46);
      kangura(kit, 7.5, 0.52, more.edge, side * 6.72, eave, 0.4);
      kangura(kit, 6, 0.52, more.edge, side * 10.5, eave, -3.4, Math.PI / 2);
      for (const z of [0.1, -6.6]) tower(kit, p, side * 10.7, z, 0.82, z > 0 ? 7 : 7.4);
    }

    // the great arch stands forward, in a frame of white flowers
    const high = 7.6;
    kit.box(5.9, high, 2.6, p.sandstone, 0, high / 2, -2.2);
    kit.add(archWall(5.9, high, 3.3, 5.9, 1.8), p.sandstone, 0, 0, -0.7);
    kit.add(archWall(3.4, 6, 1.5, 2.7, 0.2), p.sandstoneDark, 0, 0, -0.86);
    kit.add(archTrim(1.5, 2.7, 0.14, 0.08), more.cap, 0, 0, -0.64);
    opening(kit, 1.6, 2.8, 0, 0, -0.84);
    kit.add(archTrim(3.3, 5.9, 0.16, 0.08), more.cap, 0, 0, 1.1);
    const vine = (w: number, h: number) => scaleUv(new THREE.PlaneGeometry(w, h), 1, h / (w * 2));
    for (const s of [-1, 1]) {
      kit.add(vine(0.5, high - 0.5), more.vine, s * 2.25, (high - 0.5) / 2, 1.13);
      kit.add(new THREE.CylinderGeometry(0.18, 0.22, high + 0.6, 8), p.sandstone, s * 2.95, (high + 0.6) / 2, 1);
      for (const y of [2, 4, 6]) kit.add(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 8), p.sandstoneDark, s * 2.95, y, 1);
      kiosk(kit, p, s * 2.95, high + 0.6, 1, 0.3);
    }
    kit.add(vine(0.5, 5), more.vine, 0, high - 0.5, 1.14, 0, 0, Math.PI / 2);
    kangura(kit, 5.6, 0.56, more.edge, 0, high, 0.98);

    // the middle dome is the biggest
    dome(kit, 0, eave + 0.3, -4, 2.75);
    for (const s of [-1, 1]) dome(kit, s * 6.6, eave - 0.1, -4, 2.2);
  });

  // arcades round the court
  for (const side of [-1, 1]) {
    kit.at(side * (W / 2), 1, 5.6, -side * (Math.PI / 2), () => {
      kit.box(D - 1, 2.2, 0.7, p.sandstone, 0, 1.1, -0.65);
      for (let i = 0; i < 12; i++) {
        const x = -9.2 + i * 1.68;
        kit.add(archWall(1.68, 2.3, 1.1, 1.75, 0.3), p.sandstone, x, 0, -0.14);
        kit.add(archTrim(1.1, 1.75, 0.05, 0.04), more.cap, x, 0, 0.16);
        opening(kit, 1.15, 1.8, x, 0, -0.16);
      }
      kit.box(D - 1, 0.1, 1, p.sandstoneDark, 0, 2.3, -0.4);
      kangura(kit, D - 1, 0.42, more.edge, 0, 2.34, -0.1);
    });
    // the outside is pale plaster, low here so the court can be seen
    kit.box(9.8, 1.5, 0.6, p.blush, side * 8.3, 1.75, 16.4);
    for (let i = 0; i < 6; i++) {
      kit.add(archTrim(0.8, 1.05, 0.06, 0.05), more.cap, side * 8.3 - 4 + i * 1.6, 1.15, 16.7);
      if (i % 2) opening(kit, 0.74, 0.95, side * 8.3 - 4 + i * 1.6, 1.15, 16.71);
    }
    kangura(kit, 9.8, 0.46, more.edgePale, side * 8.3, 2.5, 16.6);
  }

  // gatehouse, two storeys, a tower on each corner and a row of little domes
  kit.at(0, 1, 16, 0, () => {
    const high = 5.6;
    kit.box(3.9, high, 2.4, p.sandstone, 0, high / 2, -0.5);
    kit.add(archWall(3.9, high, 2.2, 3.6, 0.7), p.sandstone, 0, 0, 0.7);
    kit.add(archTrim(2.2, 3.6, 0.12, 0.08), more.cap, 0, 0, 1.4);
    kit.add(archWall(2.3, 3.7, 1.15, 1.9, 0.15), more.panel, 0, 0, 0.75);
    opening(kit, 1.2, 1.95, 0, 0, 0.76);
    kit.add(new THREE.PlaneGeometry(3, 0.55), more.panel, 0, 4.55, 1.42);
    kit.box(1.5, 0.3, 0.04, more.cap, 0, 4.55, 1.43);
    for (const s of [-1, 1]) {
      kit.box(1.3, 4.5, 2.2, p.sandstone, s * 2.55, 2.25, -0.5);
      for (const y of [0.3, 2.3]) {
        kit.add(archWall(1.3, 2, 0.74, 1.5, 0.25), p.sandstone, s * 2.55, y, 0.6);
        kit.add(archTrim(0.74, 1.5, 0.06, 0.05), more.cap, s * 2.55, y, 0.85);
        opening(kit, 0.78, 1.5, s * 2.55, y, 0.62);
      }
      kangura(kit, 1.2, 0.4, more.edge, s * 2.55, 4.5, 0.7);
      for (const z of [0.6, -1.5]) tower(kit, p, s * 3.5, z, 0.42, 6.2);
    }
    for (let i = 0; i < 9; i++) {
      const x = -1.68 + i * 0.42;
      for (const z of [0.9, 1.3]) kit.add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5), p.sandstone, x - 0.2, high + 0.25, z);
      kit.add(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), more.cap, x, high + 0.56, 1.1);
    }
    kit.box(3.9, 0.08, 0.6, p.sandstoneDark, 0, high + 0.52, 1.1);
    // down from the edge of the terrace
    for (let i = 0; i < 8; i++) kit.box(6.6 + i * 0.2, 0.96 - i * 0.12, 0.22, p.court, 0, -1 + (0.96 - i * 0.12) / 2, 3.1 + i * 0.2);
  });

  for (const x of [-W / 2 - 0.4, W / 2 + 0.4]) for (const z of [-7.6, 16.4]) minaret(kit, p, x, z);
}

/** Three stages of red stone, each narrower, with a walkway round the top of each. */
function minaret(kit: Kit, p: Paints, x: number, z: number): void {
  kit.at(x, 0, z, Math.PI / 8, () => {
    kit.add(barrel(1.5, 1.66, 2, 8), p.sandstoneDark, 0, 1, 0);
    let y = 2;
    for (const [low, high, h] of [[1.22, 1.1, 5.2], [1.06, 0.96, 4.4], [0.92, 0.84, 3.4]] as const) {
      kit.add(barrel(high, low, h, 8), p.sandstone, 0, y + h / 2, 0);
      for (const s of [0.3, 0.62]) kit.box(0.2, 0.44, 0.08, p.dark, 0, y + h * s, low * 0.9, 0, Math.PI / 8);
      y += h;
      if (high < 0.9) break;
      kit.add(barrel(high * 1.34, high, 0.34, 8), p.sandstone, 0, y - 0.1, 0);
      kit.add(barrel(high * 1.38, high * 1.38, 0.16, 8), p.sandstoneDark, 0, y + 0.12, 0);
    }
    kiosk(kit, p, 0, y, 0, 0.86);
  });
}

/** Faces get their own corners, so the folds stay sharp. Texture goes by distance. */
function facets(faces: THREE.Vector3[][]): THREE.BufferGeometry {
  const at: number[] = [];
  const uv: number[] = [];
  for (const face of faces) {
    const [a, b] = face;
    if (!a || !b) continue;
    const along = b.clone().sub(a).normalize();
    const out = new THREE.Vector3().crossVectors(along, (face[2] as THREE.Vector3).clone().sub(a)).normalize();
    const up = out.cross(along);
    for (let i = 1; i + 1 < face.length; i++) {
      for (const v of [a, face[i], face[i + 1]] as THREE.Vector3[]) {
        at.push(v.x, v.y, v.z);
        const d = v.clone().sub(a);
        uv.push(d.dot(along), d.dot(up));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Faisal Mosque, Islamabad: eight white slabs folded like a tent, between four minarets like pencils. */
export function faisalMosque(kit: Kit, p: Paints): void {
  const tiles = roofTiles();
  tiles.repeat.setScalar(1 / 3.2);
  const roof = own(tiles, 0.3, { roughness: 0.5, side: THREE.DoubleSide });
  const lit = glowing(rungs(), "#ffe2b0");
  const wall = [own(gable(true), 0.85), own(gable(false), 0.3)] as const;
  const floor = 0.7;
  const S = 6.5; // half a side
  const GABLE = 4.9;
  const PEAK = 6.9;

  kit.box(26, floor, 22, p.concrete, 0, floor / 2, 1);
  kit.box(25.4, 0.06, 21.4, p.polished, 0, floor + 0.02, 1);

  for (let side = 0; side < 4; side++) {
    kit.at(0, floor, 0, (side * Math.PI) / 2, () => {
      // A ridge runs from the top of each gable to the middle; the seams between run to the corners.
      const gableTop = new THREE.Vector3(0, GABLE, S + 0.35);
      const faces: THREE.Vector3[][] = [];
      for (const s of [-1, 1]) {
        const foot = new THREE.Vector3(s * (S - 0.3), 0, S + 0.2);
        const peak = new THREE.Vector3(s * 0.22, PEAK, 0.62);
        const down = new THREE.Vector3(0, -0.34, 0);
        const ridge = new THREE.Vector3(0, PEAK - 0.1, 0.5);
        const top = [gableTop, foot, peak, ridge];
        faces.push(s > 0 ? top : [...top].reverse());
        faces.push([gableTop, gableTop.clone().add(down), foot.clone().add(new THREE.Vector3(-s * 0.55, 0, 0)), foot]);
        // the fins that stand up where the slabs meet
        kit.add(facets([[new THREE.Vector3(s * 0.14, PEAK - 0.5, 1.5), new THREE.Vector3(s * 0.34, PEAK - 0.5, 0.7), new THREE.Vector3(s * 0.34, PEAK + 1.15, 0.62), new THREE.Vector3(s * 0.14, PEAK + 1.15, 0.85)]]), roof);
      }
      kit.add(facets(faces), roof);

      const face = new THREE.BufferGeometry();
      face.setAttribute("position", new THREE.Float32BufferAttribute([-(S - 0.9), 0, S - 0.35, S - 0.9, 0, S - 0.35, 0, GABLE - 0.35, S - 0.35], 3));
      face.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
      face.computeVertexNormals();
      kit.add(face, wall[side ? 1 : 0]);

      // light through the seam, seen between the slabs
      const a = new THREE.Vector3(S - 0.1, 0.05, S - 0.1);
      const b = new THREE.Vector3(0.3, PEAK - 0.22, 0.3);
      const across = new THREE.Vector3(0.34, 0, -0.34);
      kit.add(scaleUv(facets([[a.clone().add(across), b.clone().add(across.clone().multiplyScalar(0.7)), b.clone().sub(across.clone().multiplyScalar(0.7)), a.clone().sub(across)]]).rotateY(0), 2.4, 1), lit);
    });
  }
  kit.add(lathe([[0.16, 0], [0.13, 0.9], [0.07, 1.2], [0.09, 1.3], [0, 2.2]], 10), paints().brass, 0, floor + PEAK + 0.1, 0);

  // entrance: a row of small folded canopies with lamps under them
  kit.at(0, floor, S + 0.5, 0, () => {
    kit.box(5.6, 0.12, 1.3, p.white, 0, 1.55, 0);
    opening(kit, 5.2, 1.4, 0, 0, -0.55);
    for (let i = 0; i < 6; i++) {
      const x = -2.25 + i * 0.9;
      kit.add(new THREE.ConeGeometry(0.5, 0.42, 4), p.lamp, x, 1.28, 0.25, 0, Math.PI / 4);
      kit.box(0.09, 1.5, 0.09, p.white, x - 0.45, 0.75, 0.55);
    }
    kit.box(0.09, 1.5, 0.09, p.white, 2.7, 0.75, 0.55);
    for (let i = 0; i < 4; i++) kit.box(6.6 + i * 0.5, 0.09, 0.3, p.marble, 0, 0.3 - i * 0.09, 0.9 + i * 0.3);
  });

  // flat-roofed walks round the court
  for (const s of [-1, 1]) {
    for (const [x, z, long, turn] of [[s * 9.4, 7.4, 5.4, 0], [s * 11.9, 4, 15, Math.PI / 2]] as const) {
      kit.at(x, floor, z, turn, () => {
        kit.box(long, 0.14, 1.2, p.white, 0, 1.3, 0);
        kit.box(long - 0.3, 0.04, 0.9, p.lamp, 0, 1.21, 0);
        for (let i = 0; i <= long / 1.35; i++) for (const d of [-0.45, 0.45]) kit.box(0.1, 1.3, 0.1, p.white, -long / 2 + 0.2 + i * 1.34, 0.65, d);
      });
    }
  }
  // sunken pool in front
  kit.add(new THREE.CylinderGeometry(2.2, 2.2, 0.16, 8), p.white, 0, floor + 0.08, 9.9, 0, Math.PI / 8);
  kit.add(new THREE.CylinderGeometry(1.9, 1.9, 0.18, 8), p.pool, 0, floor + 0.09, 9.9, 0, Math.PI / 8);

  for (const x of [-8.7, 8.7]) for (const z of [-7.4, 6]) pencil(kit, p, lit, x, floor, z);
}

/** Four ribs round a lit groove, drawn together to a point. */
function pencil(kit: Kit, p: Paints, lit: THREE.Material, x: number, y: number, z: number): void {
  const shaft = 10.4;
  const point = 5;
  kit.at(x, y, z, 0, () => {
    kit.add(new THREE.CylinderGeometry(0.72, 1.02, 0.9, 4), p.white, 0, 0.45, 0, 0, Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      kit.at(0, 0, 0, (i * Math.PI) / 2, () => {
        kit.add(scaleUv(new THREE.PlaneGeometry(0.3, shaft), 1, 22), lit, 0, shaft / 2, 0.3);
        kit.box(0.3, shaft, 0.3, p.white, 0.3, shaft / 2, 0.3);
        // a long thin triangle on each corner, leaning in
        const [a, b] = [0.45, 0.15];
        const tip = new THREE.Vector3(0.02, shaft + point, 0.02);
        const foot = [[a, a], [b, a], [b, b], [a, b]].map(([u = 0, v = 0]) => new THREE.Vector3(u, shaft, v));
        kit.add(facets(foot.map((f, k) => [foot[(k + 1) % 4] as THREE.Vector3, f, tip])), p.white);
        const glow = new THREE.PlaneGeometry(0.3, point * 0.72, 1, 1);
        const at = glow.getAttribute("position");
        for (const k of [0, 1]) at.setX(k, at.getX(k) * 0.25);
        kit.add(scaleUv(glow, 1, 8), lit, 0, shaft + point * 0.36, 0.2, -0.05);
      });
    }
    kit.box(1, 0.24, 1, p.white, 0, shaft - 0.5, 0);
    kit.box(1, 0.16, 1, p.white, 0, shaft + 0.1, 0);
    kit.add(lathe([[0.05, 0], [0.07, 0.1], [0.02, 0.24], [0, 0.6]], 8), paints().brass, 0, shaft + point - 0.1, 0);
  });
}
