import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Collects shapes and joins those that share a material, so a house of a few thousand pieces
 * costs the graphics card a couple of dozen draws.
 */
export class Kit {
  private readonly parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private matrix = new THREE.Matrix4();

  /** Everything added inside `build` is placed relative to this spot. */
  at(x: number, y: number, z: number, turn: number, build: () => void): void {
    const before = this.matrix;
    this.matrix = before
      .clone()
      .multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    build();
    this.matrix = before;
  }

  add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(flat.attributes)) {
      if (!["position", "normal", "uv"].includes(name)) flat.deleteAttribute(name);
    }
    const place = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      .setPosition(x, y, z);
    flat.applyMatrix4(this.matrix.clone().multiply(place));
    const list = this.parts.get(material);
    if (list) list.push(flat);
    else this.parts.set(material, [flat]);
  }

  /** A box whose texture keeps its real size on every side. */
  box(
    w: number, h: number, d: number, material: THREE.Material,
    x: number, y: number, z: number, rx = 0, ry = 0, rz = 0,
  ): void {
    this.add(sizedBox(w, h, d), material, x, y, z, rx, ry, rz);
  }

  finish(): THREE.Group {
    const group = new THREE.Group();
    for (const [material, list] of this.parts) {
      const merged = mergeGeometries(list);
      const mesh = new THREE.Mesh(merged, material);
      const glows = material instanceof THREE.MeshBasicMaterial;
      mesh.castShadow = !glows;
      mesh.receiveShadow = !glows;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      for (const g of list) g.dispose();
    }
    this.parts.clear();
    return group;
  }
}

/** Box with texture coordinates in world units, so bricks are the same size everywhere. */
export function sizedBox(w: number, h: number, d: number): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(w, h, d);
  const uv = box.getAttribute("uv");
  // three.js order: +x, -x, +y, -y, +z, -z, four corners each
  const sizes: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  sizes.forEach(([u, v], side) => {
    for (let i = side * 4; i < side * 4 + 4; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  });
  return box;
}

export function scaleUv(g: THREE.BufferGeometry, u: number, v: number): THREE.BufferGeometry {
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return g;
}

/** Outline of a Mughal many-lobed arch, standing on y = 0. */
function lobedArch(path: THREE.Path, half: number, spring: number, rise: number): void {
  path.moveTo(-half, 0);
  path.lineTo(-half, spring);
  // lobes get smaller towards the pointed top
  const points: [number, number][] = [[-half, 0], [-0.86 * half, 0.36], [-0.58 * half, 0.64], [-0.27 * half, 0.83], [0, 1]];
  const lobe = (a: [number, number], b: [number, number]) => {
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const out = 0.17;
    const sign = mx < 0 ? -1 : 1;
    path.quadraticCurveTo(mx + sign * half * out, spring + rise * (my + out * 0.9), b[0], spring + rise * b[1]);
  };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (a && b) lobe(a, b);
  }
  const right = points.map(([x, y]): [number, number] => [-x, y]).reverse();
  for (let i = 0; i + 1 < right.length; i++) {
    const a = right[i];
    const b = right[i + 1];
    if (a && b) lobe(a, b);
  }
  path.lineTo(half, 0);
  path.closePath();
}

/** A panel of wall with a lobed arch cut through it. */
export function archWall(w: number, h: number, opening: number, top: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.closePath();
  const hole = new THREE.Path();
  const rise = opening * 0.42;
  lobedArch(hole, opening / 2, top - rise, rise);
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 });
}

/** The raised edge that follows an arch. */
export function archTrim(opening: number, top: number, width: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const rise = opening * 0.42;
  const grow = (opening + width * 2) / opening;
  lobedArch(shape, opening / 2 + width, top - rise, rise * grow);
  const hole = new THREE.Path();
  lobedArch(hole, opening / 2, top - rise, rise);
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 });
}

export function lathe(points: [number, number][], sides = 12): THREE.BufferGeometry {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides);
}
