import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded } from "./textures.ts";

export type Draw = (g: CanvasRenderingContext2D, random: () => number) => void;

/** A picture with holes in it, for cards that stand in for many leaves. */
export function card(draw: Draw, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2D canvas");
  draw(g, seeded(seed));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const leafy: Draw = (g, random) => {
  for (let i = 0; i < 120; i++) {
    const r = Math.sqrt(random()) * 104;
    const a = random() * Math.PI * 2;
    g.save();
    g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    g.rotate(a + random() * 2 - 1);
    const long = 13 + random() * 12;
    g.fillStyle = `hsl(${88 + random() * 34} ${26 + random() * 22}% ${34 + (i / 120) * 26 + random() * 12}%)`;
    g.beginPath();
    g.moveTo(-long, 0);
    g.quadraticCurveTo(0, -long * 0.42, long, 0);
    g.quadraticCurveTo(0, long * 0.42, -long, 0);
    g.fill();
    g.restore();
  }
};

/** Pine: one drooping branch, stem at the top edge. */
const needles: Draw = (g, random) => {
  g.lineCap = "round";
  for (let i = 0; i < 420; i++) {
    const along = random();
    const wide = Math.sin(Math.min(along * 1.25, 1) * Math.PI * 0.62) * 112 * (1.12 - along * 0.75);
    const side = random() < 0.5 ? -1 : 1;
    const x = 128 + side * random() * wide * 0.7;
    const y = 6 + along * 236;
    g.strokeStyle = `hsl(${118 + random() * 30} ${20 + random() * 18}% ${26 + random() * 24}%)`;
    g.lineWidth = 2 + random() * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + side * (8 + random() * 18), y + 8 + random() * 18);
    g.stroke();
  }
};

const blades: Draw = (g, random) => {
  for (let i = 0; i < 46; i++) {
    const x = 20 + random() * 216;
    const tip = x + random() * 80 - 40;
    const top = 20 + random() * 130;
    g.fillStyle = `hsl(${74 + random() * 34} ${28 + random() * 20}% ${34 + random() * 24}%)`;
    g.beginPath();
    g.moveTo(x - 5, 256);
    g.quadraticCurveTo(x, 150, tip, top);
    g.quadraticCurveTo(x + 6, 160, x + 5, 256);
    g.fill();
  }
};

const cut = (map: THREE.Texture, color: string) =>
  new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.5 });

let made: { leaf: THREE.MeshStandardMaterial; leafDark: THREE.MeshStandardMaterial; pine: THREE.MeshStandardMaterial; grass: THREE.MeshStandardMaterial } | null = null;
export function leafPaints() {
  if (!made) {
    const leaves = card(leafy, 31);
    made = { leaf: cut(leaves, "#c8d8a8"), leafDark: cut(leaves, "#86a37c"), pine: cut(card(needles, 8), "#a9bfa8"), grass: cut(card(blades, 12), "#b9c48a") };
  }
  return made;
}

/** A clump of leaves: cards scattered over a ball, lit as if the ball were solid. */
export function clump(radius: number, seed: number, cards = 26): THREE.BufferGeometry {
  const random = seeded(seed);
  const parts: THREE.BufferGeometry[] = [];
  const out = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const facing = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < cards; i++) {
    const y = 1 - ((i + 0.5) / cards) * 2;
    const a = i * 2.399 + random() * 0.5;
    const flat = Math.sqrt(1 - y * y);
    out.set(Math.cos(a) * flat, y, Math.sin(a) * flat);
    const size = radius * (1 + random() * 0.45);
    const tilt = out.clone().add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.1)).normalize();
    const quad = new THREE.PlaneGeometry(size, size).rotateZ(random() * 6.28).applyQuaternion(spin.setFromUnitVectors(facing, tilt));
    const from = radius * (0.5 + random() * 0.35);
    quad.translate(out.x * from, out.y * from, out.z * from);
    const normal = quad.getAttribute("normal");
    for (let k = 0; k < normal.count; k++) normal.setXYZ(k, out.x, out.y, out.z);
    parts.push(quad);
  }
  return mergeGeometries(parts);
}

/** A chir pine: rings of drooping branches, wider towards the bottom. */
export function pineTree(high: number, seed: number): THREE.BufferGeometry {
  const random = seeded(seed);
  const parts: THREE.BufferGeometry[] = [];
  const rings = 7;
  for (let r = 0; r < rings; r++) {
    const up = 0.24 + (r / rings) * 0.74;
    const reach = high * 0.36 * (1.1 - up) + high * 0.05;
    const around = 7 - Math.floor(r / 2);
    for (let i = 0; i < around; i++) {
      const branch = new THREE.PlaneGeometry(reach * 1.1, reach * 1.35).translate(0, -reach * 0.62, 0).rotateX(-0.95 - random() * 0.3);
      branch.rotateY((i / around) * Math.PI * 2 + r * 0.6 + random() * 0.4).translate(0, high * up, 0);
      parts.push(branch);
    }
  }
  const all = mergeGeometries(parts);
  const at = all.getAttribute("position");
  const normal = all.getAttribute("normal");
  const n = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    n.set(at.getX(i), high * 0.25, at.getZ(i)).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return all;
}

/** Two crossed cards of grass. */
export function tuft(size: number): THREE.BufferGeometry {
  const one = new THREE.PlaneGeometry(size * 1.3, size).translate(0, size / 2, 0);
  const both = mergeGeometries([one, one.clone().rotateY(1.4)]);
  const normal = both.getAttribute("normal");
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  return both;
}
