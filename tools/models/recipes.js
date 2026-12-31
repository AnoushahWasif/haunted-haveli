// What is done to each downloaded model. Everything ends up facing +x, standing on y = 0, one unit long.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { MeshoptSimplifier } from "three/addons/libs/meshopt_simplifier.module.js";

const QUARTER = Math.PI / 2;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const light = ([r, g, b]) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
/** 0 at a, 1 at b, either way round. */
const step = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function dots(seed) {
  const hash = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed) * 43758.5453;
    return s - Math.floor(s);
  };
  /** Distance to the nearest scattered dot, in cells, and that dot's own random number. */
  return (x, y, z) => {
    let best = 9;
    let id = 0;
    const [cx, cy, cz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const [a, b, c] = [cx + i, cy + j, cz + k];
      const d = Math.hypot(a + 0.2 + hash(a, b, c) * 0.6 - x, b + 0.2 + hash(b, c, a) * 0.6 - y, c + 0.2 + hash(c, a, b) * 0.6 - z);
      if (d < best) [best, id] = [d, hash(a + 3, b, c)];
    }
    return [best, id];
  };
}
const spots = dots(1);
const fine = dots(9);

const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** A part that wasn't in the download, with its own small picture. */
const extra = (geometry, draw) => {
  const canvas = new OffscreenCanvas(128, 128);
  draw(canvas.getContext("2d"));
  return { geometry, canvas };
};
const plain = (colour) => (g) => { g.fillStyle = colour; g.fillRect(0, 0, 128, 128); };
const bands = (...colours) => (g) => colours.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * 128) / colours.length, 128, 128 / colours.length + 1); });
const tube = (points, radius, sides = 7, steps = 14) => {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(line, steps, 1, sides);
  const at = g.getAttribute("position");
  for (let i = 0; i <= steps; i++) {
    const c = line.getPointAt(i / steps);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const r = radius(i / steps);
      at.setXYZ(k, c.x + (at.getX(k) - c.x) * r, c.y + (at.getY(k) - c.y) * r, c.z + (at.getZ(k) - c.z) * r);
    }
  }
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); // down the picture is along the tube
  g.computeVertexNormals();
  return g;
};

/** The corner of the body that scores highest, as a place to fix something on. */
const farthest = (body, score) => {
  const at = body.getAttribute("position");
  const p = new THREE.Vector3();
  const best = new THREE.Vector3();
  let most = -Infinity;
  for (let i = 0; i < at.count; i++) {
    const s = score(p.fromBufferAttribute(at, i));
    if (s > most) [most] = [s, best.copy(p)];
  }
  return best;
};

const RECIPES = {
  // a rough-legged buzzard, darkened, with the kite's forked tail
  kite: {
    turn: QUARTER, tris: 6000, keep: ({ y }) => y > 0.17,
    bend: (p) => { if (p.x < 0.22) p.x += Math.max(0, 1 - Math.abs(p.z) / 0.1) * 0.09 * step(0.22, 0.05, p.x); },
    paint: (c) => { const l = light(c); return [l * 150 + 14, l * 118 + 8, l * 88 + 4]; },
  },
  owlet: { turn: QUARTER, tris: 6000, paint: (c) => mix(c, [light(c) * 235, light(c) * 215, light(c) * 185], 0.45) },
  // a sage grouse, greyer and longer in the tail, with a hornbill's beak
  hornbill: {
    turn: Math.PI, tris: 5000, keep: ({ y }) => y > 0.115,
    bend: (p) => { if (p.x < 0.3) p.x -= (0.3 - p.x) * 0.55; },
    paint: (c, p) => {
      const l = Math.max(0, light(c) - 0.12) * 1.5;
      const grey = [l * 190 + 34, l * 180 + 32, l * 172 + 32];
      if (!p) return grey;
      if (p.x < -0.12) return [226, 220, 208];
      return p.x < -0.03 ? [52, 48, 50] : mix(grey, [232, 228, 220], step(0.3, 0.2, p.y) * 0.35);
    },
    add: (body) => {
      const tip = farthest(body, (p) => (p.x > 0.5 && p.y > 0.4 ? Math.hypot(p.x - 0.5, p.z) : 0));
      const neck = farthest(body, (p) => (Math.hypot(p.x - tip.x, p.z - tip.z) < 0.11 ? p.y : 0));
      const aim = Math.atan2(-(tip.z - neck.z), tip.x - neck.x);
      const fix = (g) => g.rotateY(aim).translate(tip.x, tip.y, tip.z);
      return [
        extra(fix(tube([[-0.05, 0.012, 0], [0.04, 0.012, 0], [0.13, -0.03, 0], [0.19, -0.105, 0]], (t) => 0.034 * (1 - t) + 0.004, 9)), bands("#4a4138", "#8d8064", "#d9cda4", "#e6dcb8")),
        extra(fix(tube([[-0.06, 0.04, 0], [0, 0.05, 0], [0.075, 0.028, 0]], (t) => 0.02 * (1 - t) + 0.003, 8)), plain("#2f2a28")),
      ];
    },
  },
  // wings wrapped round the body and turned over: how a flying fox hangs
  bat: {
    turn: Math.PI, tris: 6000,
    bend: (p) => {
      const side = Math.sign(p.z);
      const out = Math.abs(p.z) - 0.055;
      if (out > 0) {
        const a = Math.min(out / 0.445, 1) * 2.05;
        const r = 0.112;
        const lean = p.x * 0.4;
        p.set(0.035 + Math.sin(a) * r + lean, p.y * 0.95, side * (0.012 + Math.max(Math.cos(a) * 0.045 + 0.04, 0.004)));
      }
    },
    after: (g) => g.rotateZ(Math.PI),
    paint: (c) => { const l = light(c); return [l * 175 + 12, l * 120 + 8, l * 90 + 8]; },
  },
  // a bobcat with a leopard's coat and tail
  leopard: {
    corner: true, tris: 9000,
    paint: (c, p) => {
      const l = light(c);
      const pale = step(0.55, 0.78, l);
      const coat = mix([Math.min(l * 330 + 34, 238), Math.min(l * 262 + 22, 200), l * 172 + 12], [l * 285, l * 268, l * 232], pale);
      if (!p) return coat;
      const body = p.y > 0.2 && p.x > 0.24 && p.x < 0.78;
      const k = body ? 27 : 34;
      const [far, id] = spots(p.x * k, p.y * k, p.z * k);
      const [rough] = fine(p.x * 90, p.y * 90, p.z * 90);
      const d = far + (rough - 0.5) * 0.12;
      const face = Math.hypot(p.x - 0.215, p.y - 0.47) < 0.085 && p.z > 0.4;
      if (face) return coat;
      const dark = [34, 22, 15];
      if (body && id > 0.18) {
        const ring = step(0.24, 0.31, d) * step(0.56, 0.47, d) * (rough > 0.3 ? 1 : 0.15);
        return mix(mix(coat, [l * 250, l * 150, l * 70], step(0.32, 0.22, d) * 0.6), dark, ring * 0.97);
      }
      return mix(coat, dark, step(0.36, 0.28, d) * 0.92);
    },
    add: (body) => { const { x, y, z } = farthest(body, (p) => (p.y > 0.2 ? p.x : 0)); return [extra(tube([[x - 0.04, y, z], [x + 0.06, y - 0.03, z + 0.01], [x + 0.14, y - 0.14, z + 0.05], [x + 0.25, 0.03, z + 0.12], [x + 0.38, 0.05, z + 0.17], [x + 0.46, 0.15, z + 0.17]], (t) => 0.026 - t * 0.006, 8, 24), (g) => {
      g.fillStyle = "#c98f4e";
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = "#2a1b12";
      for (let i = 0; i < 90; i++) g.fillRect((i * 53) % 128, (i * 37) % 128, 13, i % 3 ? 5 : 8);
      g.fillRect(0, 118, 128, 10);
    })]; },
  },
  monkey: { turn: QUARTER, tris: 6000, paint: (c) => mix(c, [light(c) * 285, light(c) * 232, light(c) * 172], 0.4) },
  // a guinea pig's shape in a porcupine's colours, under a coat of quills
  porcupine: {
    turn: QUARTER, tris: 3500, materials: ["body", "material"],
    bend: (p) => { if (p.x > 0.7) p.y -= (p.x - 0.7) * 0.25; },
    paint: (c, p) => {
      const l = light(c);
      const dark = [l * 62 + 22, l * 50 + 17, l * 44 + 15];
      return p && p.x > 0.6 && p.x < 0.72 && p.y < 0.24 ? [190, 180, 165] : dark;
    },
    add: (body) => {
      const random = seeded(4);
      const pick = new MeshSurfaceSampler(new THREE.Mesh(body)).setRandomGenerator(random).build();
      const quills = [];
      const [p, n, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
      while (quills.length < 1000) {
        pick.sample(p, n);
        if (p.x > 0.68 || p.y < 0.15 || n.y < -0.1) continue;
        const rear = 1 - p.x / 0.68;
        n.add(new THREE.Vector3(-1.2 - random() * 0.5, 0.25 + random() * 0.4, random() * 0.5 - 0.25)).normalize();
        const long = (0.13 + rear * 0.3) * (0.7 + random() * 0.5);
        quills.push(new THREE.CylinderGeometry(0.001, 0.0065, long, 3, 1, true).translate(0, long / 2, 0)
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n)).translate(p.x, p.y, p.z));
      }
      return [extra(mergeGeometries(quills), bands("#f3ead8", "#2a1f1a", "#efe5d0", "#33261f", "#e6dac2", "#2a1f1a"))];
    },
  },
  // a common pheasant in the kalij's blue-black, with a shorter tail and a crest
  kalij: {
    turn: Math.PI, tris: 6000, keep: ({ y }) => y > 0.105,
    bend: (p) => { if (p.x < 0.46) { p.y += Math.sin((0.46 - p.x) * 4) * 0.02; p.x = 0.46 - (0.46 - p.x) * 0.62; } },
    paint: (c, p) => {
      const l = light(c);
      const ink = [l * l * 120 + 12, l * l * 128 + 14, l * l * 175 + 26];
      if (!p) return ink;
      if (p.y > 0.43 && c[0] > 95 && c[0] > c[1] * 1.45) return [190, 30, 34];
      if (p.y < 0.13) return mix(c, [150, 140, 128], 0.5);
      const rump = step(0.36, 0.46, p.x) * step(0.62, 0.52, p.x);
      const breast = step(0.74, 0.82, p.x) * step(0.36, 0.28, p.y);
      return mix(ink, [205, 205, 212], Math.max(rump, breast * 0.8) * step(0.42, 0.62, l));
    },
    add: (body) => { const top = farthest(body, (p) => p.y); return [extra(mergeGeometries([-0.012, -0.004, 0.004, 0.012].map((z) => tube([[top.x + 0.01, top.y - 0.008, top.z + z * 0.6], [top.x - 0.025, top.y + 0.012, top.z + z], [top.x - 0.07, top.y + 0.012, top.z + z * 1.6]], (t) => 0.008 * (1 - t) + 0.001, 5, 6))), bands("#a9a7b2", "#d5d3dc"))]; },
  },
  // a museum's black-fronted duiker, about the size and shape of a barking deer, given antlers
  deer: {
    corner: true, tris: 7000,
    add: () => [extra(mergeGeometries([-1, 1].map((s) => mergeGeometries([
      tube([[0.862, 0.735, s * 0.012 + 0.2], [0.845, 0.79, s * 0.024 + 0.2], [0.832, 0.85, s * 0.03 + 0.2], [0.845, 0.885, s * 0.02 + 0.2]], (t) => 0.0085 * (1 - t) + 0.002, 6, 8),
      tube([[0.842, 0.8, s * 0.025 + 0.2], [0.862, 0.825, s * 0.03 + 0.2]], (t) => 0.0055 * (1 - t) + 0.001, 5, 3),
    ]))), bands("#6b4a30", "#a8916c", "#d8c8a6"))],
  },
  bus: { turn: QUARTER, tris: 3200, hard: true },
  truck: {
    turn: QUARTER, tris: 9000, hard: true,
    // the back carried a portrait of a man in a film studio's costume: flowers instead
    redraw: (g, w, h, index) => {
      if (index !== 0) return;
      g.save();
      g.translate(w * 0.762, h * 0.887);
      g.scale(w / 640, h / 640);
      g.fillStyle = "#0f5f58";
      g.fillRect(-60, -44, 120, 88);
      g.fillStyle = "#c8203a";
      g.beginPath();
      g.arc(0, 0, 37, 0, 7);
      g.fill();
      for (const [n, far, size, colour] of [[12, 28, 7, "#ffd23e"], [8, 18, 8, "#f6efe0"], [6, 9, 6, "#e65aa0"]]) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283;
          g.fillStyle = colour;
          g.beginPath();
          g.ellipse(Math.cos(a) * far, Math.sin(a) * far, size, size * 0.55, a, 0, 7);
          g.fill();
        }
      }
      for (const x of [-49, 49]) for (const y of [-32, 0, 32]) {
        g.fillStyle = y ? "#ffd23e" : "#e65aa0";
        g.beginPath();
        g.arc(x, y, 7, 0, 7);
        g.fill();
      }
      g.restore();
    },
  },
  qingqi: { turn: QUARTER, tris: 4200, hard: true },
};
export const NAMES = Object.keys(RECIPES);

function flat(mesh) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  g.applyMatrix4(mesh.matrixWorld);
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
    const from = g.getAttribute(name);
    const to = new Float32Array(g.getAttribute("position").count * size);
    if (from) for (let i = 0; i < from.count; i++) for (let k = 0; k < size; k++) to[i * size + k] = from.getComponent(i, k);
    out.setAttribute(name, new THREE.BufferAttribute(to, size));
  }
  return out;
}

/** Same direction for every corner at the same place, so cuts in the picture don't show as creases. */
function smooth(g) {
  const at = g.getAttribute("position");
  const sums = new Map();
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const key = (i) => `${at.getX(i).toFixed(5)},${at.getY(i).toFixed(5)},${at.getZ(i).toFixed(5)}`;
  const index = g.index;
  for (let i = 0; i < index.count; i += 3) {
    const f = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    a.fromBufferAttribute(at, f[0]);
    b.fromBufferAttribute(at, f[1]).sub(a);
    c.fromBufferAttribute(at, f[2]).sub(a);
    b.cross(c);
    for (const v of f) {
      const k = key(v);
      const sum = sums.get(k) ?? new THREE.Vector3();
      sums.set(k, sum.add(b));
    }
  }
  const normal = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const sum = sums.get(key(i));
    // two faces back to back cancel out, and a point facing nowhere draws as a broken pixel
    (sum?.lengthSq() ? sum.clone().normalize() : new THREE.Vector3(0, 1, 0)).toArray(normal, i * 3);
  }
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
}

function slim(g, tris) {
  const index = Uint32Array.from(g.index.array);
  if (index.length <= tris * 3) return;
  const count = g.getAttribute("position").count;
  const side = new Float32Array(count * 5);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) side[i * 5 + k] = g.getAttribute("normal").getComponent(i, k);
    for (let k = 0; k < 2; k++) side[i * 5 + 3 + k] = g.getAttribute("uv").getComponent(i, k);
  }
  const [less] = MeshoptSimplifier.simplifyWithAttributes(index, g.getAttribute("position").array, 3, side, 5, [0.15, 0.15, 0.15, 0.4, 0.4], null, tris * 3, 1, []);
  g.setIndex(new THREE.BufferAttribute(less, 1));
}

/** Where on the body each dot of the picture lands. */
function placesOf(g, w, h) {
  const places = new Float32Array(w * h * 3).fill(NaN);
  const at = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < g.index.count; i += 3) {
    const f = [0, 1, 2].map((k) => g.index.getX(i + k));
    const [[ax, ay], [bx, by], [cx, cy]] = f.map((v) => [uv.getX(v) * w, uv.getY(v) * h]);
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (!area) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 2)); y <= Math.min(h - 1, Math.max(ay, by, cy) + 2); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 2)); x <= Math.min(w - 1, Math.max(ax, bx, cx) + 2); x++) {
        const q = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / area;
        const r = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / area;
        const inside = Math.min(q, r, 1 - q - r);
        const k = (y * w + x) * 3;
        // two dots of overlap past each edge, but never over a dot that is properly inside another piece
        if (inside < 0 && (inside < -2.5 / Math.sqrt(Math.abs(area)) || !Number.isNaN(places[k]))) continue;
        for (let n = 0; n < 3; n++) places[k + n] = at.getComponent(f[0], n) * (1 - q - r) + at.getComponent(f[1], n) * q + at.getComponent(f[2], n) * r;
      }
    }
  }
  return places;
}

const base64 = async (blob) => new Promise((done) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result.split(",")[1]);
  reader.readAsDataURL(blob);
});

export async function bake(name) {
  await MeshoptSimplifier.ready;
  const recipe = RECIPES[name];
  const { scene } = await new GLTFLoader().loadAsync(`/glb/${name}.glb`);
  scene.updateMatrixWorld(true);
  const parts = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || (recipe.materials && !recipe.materials.includes(o.material.name))) return;
    const list = parts.get(o.material) ?? [];
    list.push(flat(o));
    parts.set(o.material, list);
  });
  const pictures = [...parts.keys()].map((m) => m.map?.image ?? null);
  const shapes = [...parts.values()].map((list) => mergeGeometries(list));

  // turn, stand on the ground, make it one unit long
  const box = new THREE.Box3();
  for (const g of shapes) {
    g.rotateY(recipe.turn ?? 0).computeBoundingBox();
    box.union(g.boundingBox);
  }
  const long = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  for (const g of shapes) g.translate(-box.min.x, -box.min.y, recipe.corner ? -box.min.z : -(box.min.z + box.max.z) / 2).scale(1 / long, 1 / long, 1 / long);

  const cells = shapes.map((g, i) => ({ g, picture: pictures[i] }));
  const corners = cells.reduce((sum, c) => sum + c.g.getAttribute("position").count, 0);
  const cut = cells.map(({ g, picture }) => {
    const p = new THREE.Vector3();
    const at = g.getAttribute("position");
    const index = [];
    for (let k = 0; k < at.count; k += 3) {
      const inside = !recipe.keep || [0, 1, 2].every((n) => recipe.keep(p.fromBufferAttribute(at, k + n)));
      if (inside) index.push(k, k + 1, k + 2);
    }
    g.setIndex(index);
    if (recipe.bend) for (let k = 0; k < at.count; k++) {
      recipe.bend(p.fromBufferAttribute(at, k));
      at.setXYZ(k, p.x, p.y, p.z);
    }
    if (!recipe.hard) g.deleteAttribute("normal");
    let one = mergeVertices(g, 1e-5);
    if (!recipe.hard) smooth(one);
    const kept = one.clone();
    slim(one, Math.max(60, Math.round((recipe.tris * index.length) / corners)));
    if (!recipe.hard) smooth(one);
    return { g: one, kept, picture };
  });

  const added = (recipe.add?.(mergeGeometries(cut.map((c) => c.g))) ?? []).map(({ geometry, canvas }) => {
    const g = geometry.index ? geometry : mergeVertices(geometry);
    return { g, canvas };
  });

  // one picture for all: the big ones in a row, the small added ones underneath
  const size = 1024;
  const wide = cut.length > 2 ? 2 : cut.length;
  const cell = size / wide;
  const rows = Math.ceil(cut.length / wide);
  const sheet = new OffscreenCanvas(size, rows * cell + (added.length ? 128 : 0));
  const g2 = sheet.getContext("2d", { willReadFrequently: true });
  const finals = [];
  for (const [i, { g, kept, picture }] of cut.entries()) {
    const [x, y] = [(i % wide) * cell, Math.floor(i / wide) * cell];
    const one = new OffscreenCanvas(cell, cell);
    const c = one.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#777";
    c.fillRect(0, 0, cell, cell);
    if (picture) c.drawImage(picture, 0, 0, cell, cell);
    recipe.redraw?.(c, cell, cell, i);
    if (recipe.paint) {
      const image = c.getImageData(0, 0, cell, cell);
      const places = placesOf(kept, cell, cell);
      const p = new THREE.Vector3();
      for (let k = 0; k < cell * cell; k++) {
        const here = Number.isNaN(places[k * 3]) ? null : p.fromArray(places, k * 3);
        const colour = recipe.paint([image.data[k * 4], image.data[k * 4 + 1], image.data[k * 4 + 2]], here);
        for (let n = 0; n < 3; n++) image.data[k * 4 + n] = colour[n];
      }
      c.putImageData(image, 0, 0);
    }
    g2.drawImage(one, x, y);
    const uv = g.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (x + THREE.MathUtils.clamp(uv.getX(k), 0, 1) * cell) / sheet.width, (y + THREE.MathUtils.clamp(uv.getY(k), 0, 1) * cell) / sheet.height);
    finals.push(g);
  }
  for (const [i, { g, canvas }] of added.entries()) {
    g2.drawImage(canvas, i * 128, rows * cell);
    const uv = g.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i * 128 + 3 + uv.getX(k) * 122) / sheet.width, (rows * cell + 3 + uv.getY(k) * 122) / sheet.height);
    finals.push(g);
  }
  let whole = mergeGeometries(finals.map((g) => { const f = g.toNonIndexed(); for (const n of Object.keys(f.attributes)) if (!["position", "normal", "uv"].includes(n)) f.deleteAttribute(n); return f; }));
  recipe.after?.(whole);
  whole = mergeVertices(whole, 1e-5);
  whole.computeBoundingBox();
  const { min, max } = whole.boundingBox;
  const at = whole.getAttribute("position");
  const count = at.count;
  if (count > 65535) throw new Error(`${name} has ${count} corners`);
  const pad = (n) => Math.ceil(n / 4) * 4;
  const sizes = [32, pad(count * 6), pad(count * 3), count * 4, pad(whole.index.count * 2)];
  const buffer = new ArrayBuffer(sizes.reduce((a, b) => a + b));
  new Uint32Array(buffer, 0, 2).set([count, whole.index.count]);
  new Float32Array(buffer, 8, 6).set([...min.toArray(), ...max.toArray()]);
  const facing = whole.getAttribute("normal");
  const n = new THREE.Vector3();
  for (let i = 0; i < count; i++) if (!(n.fromBufferAttribute(facing, i).length() > 0.1)) facing.setXYZ(i, 0, 1, 0);
  let from = sizes[0];
  const places = new Uint16Array(buffer, from, count * 3);
  const normals = new Int8Array(buffer, (from += sizes[1]), count * 3);
  const uvs = new Uint16Array(buffer, (from += sizes[2]), count * 2);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      const [a, b] = [min.getComponent(k), max.getComponent(k)];
      places[i * 3 + k] = Math.round(((at.getComponent(i, k) - a) / (b - a || 1)) * 65535);
      normals[i * 3 + k] = Math.round(facing.getComponent(i, k) * 127);
    }
    for (let k = 0; k < 2; k++) uvs[i * 2 + k] = Math.round(whole.getAttribute("uv").getComponent(i, k) * 65535);
  }
  new Uint16Array(buffer, from + sizes[3], whole.index.count).set(whole.index.array);
  return {
    shape: await base64(new Blob([buffer])),
    picture: await base64(await sheet.convertToBlob({ type: "image/webp", quality: 0.78 })),
    about: `${whole.index.count / 3} triangles, ${max.clone().sub(min).toArray().map((v) => v.toFixed(2)).join(" x ")}`,
  };
}
