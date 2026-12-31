import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { card, type Draw } from "./leaves.ts";
import { seeded } from "./textures.ts";

/** Rings of petals seen from above, in greys, so one picture does for every colour. */
const petals = (rings: [count: number, from: number, to: number, wide: number][], heart: string): Draw => (g, random) => {
  g.translate(128, 128);
  for (const [count, from, to, wide] of rings) {
    for (let i = 0; i < count; i++) {
      g.save();
      g.rotate((i / count) * Math.PI * 2 + random() * 0.15);
      const tip = to * (0.9 + random() * 0.1);
      const shade = g.createLinearGradient(from, 0, tip, 0);
      shade.addColorStop(0, `hsl(0 0% ${46 + random() * 10}%)`);
      shade.addColorStop(1, `hsl(0 0% ${84 + random() * 16}%)`);
      g.fillStyle = shade;
      g.strokeStyle = "rgb(60 60 60 / 45%)";
      g.beginPath();
      g.moveTo(from, 0);
      g.bezierCurveTo(from + 8, -wide, tip - 6, -wide, tip, 0);
      g.bezierCurveTo(tip - 6, wide, from + 8, wide, from, 0);
      g.fill();
      g.stroke();
      g.restore();
    }
  }
  g.fillStyle = heart;
  g.beginPath();
  g.arc(0, 0, 12, 0, 7);
  g.fill();
};

const KINDS = {
  /** Chrysanthemum: long thin petals, many deep. */
  mum: petals([[30, 30, 122, 8], [26, 22, 98, 8], [20, 14, 72, 7], [14, 6, 46, 6]], "#b9b9b9"),
  /** Marigold: short, wide and ruffled. */
  marigold: petals([[15, 40, 122, 20], [13, 30, 98, 18], [11, 18, 74, 16], [9, 4, 48, 12]], "#8f8f8f"),
  /** Five plain petals. */
  small: petals([[5, 6, 118, 46]], "#ffe9a0"),
};
export type Bloom = keyof typeof KINDS;

const paints = new Map<Bloom, THREE.MeshStandardMaterial>();
export function bloomPaint(kind: Bloom): THREE.MeshStandardMaterial {
  let paint = paints.get(kind);
  if (!paint) {
    paint = new THREE.MeshStandardMaterial({ map: card(KINDS[kind], 5), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
    paints.set(kind, paint);
  }
  return paint;
}

/** One flower: cupped rings of petals inside each other. */
export function bloom(size: number, colour: string, layers = 2): THREE.BufferGeometry {
  const c = new THREE.Color(colour);
  const parts = Array.from({ length: layers }, (_, i) => {
    const r = size * (1 - i * 0.3);
    const g = new THREE.CircleGeometry(r, 12).rotateX(-Math.PI / 2).rotateY(i * 0.7);
    const at = g.getAttribute("position");
    // the middle sits low and the edge lifts, more so for the inner rings
    for (let k = 1; k < at.count; k++) at.setY(k, r * (0.12 + i * 0.35));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Array.from({ length: at.count }, () => [c.r, c.g, c.b]).flat()), 3));
    g.computeVertexNormals();
    return g;
  });
  return mergeGeometries(parts);
}

/** A round patch of flowers, each on its own stem height. */
export function patch(n: number, reach: number, size: number, colours: string[], high: [number, number], seed: number, dome = 0): THREE.BufferGeometry {
  const random = seeded(seed);
  return mergeGeometries(Array.from({ length: n }, (_, i) => {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.4) / n) * reach;
    const y = high[0] + random() * (high[1] - high[0]) - (dome * r * r) / reach;
    return bloom(size * (0.8 + random() * 0.4), colours[Math.floor(random() * colours.length)] ?? "#fff")
      .rotateZ(-Math.cos(a) * r * 0.5 + random() * 0.3).rotateX(Math.sin(a) * r * 0.5 + random() * 0.5)
      .translate(Math.cos(a) * r, y, Math.sin(a) * r);
  }));
}

type Point = [number, number];
/** Fore wing and hind wing, drawn root at the left middle, tip to the right. */
const FORE: Point[] = [[8, 128], [70, 46], [168, 8], [232, 14], [240, 44], [204, 104], [150, 134], [60, 140]];
const HIND: Point[] = [[10, 134], [80, 128], [150, 138], [196, 172], [190, 220], [140, 246], [84, 226], [40, 180]];

function trace(g: CanvasRenderingContext2D, points: Point[]): void {
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath();
  points.forEach((p, i) => {
    const next = points[(i + 1) % points.length] as Point;
    if (i === 0) g.moveTo(...mid(points.at(-1) as Point, p));
    g.quadraticCurveTo(...p, ...mid(p, next));
  });
  g.closePath();
}

const wing = (paint: (g: CanvasRenderingContext2D, which: "fore" | "hind", random: () => number) => void): Draw => (g, random) => {
  for (const [which, shape] of [["hind", HIND], ["fore", FORE]] as const) {
    g.save();
    trace(g, shape);
    g.clip();
    paint(g, which, random);
    g.strokeStyle = "rgb(20 12 10 / 60%)";
    g.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const a = which === "fore" ? -1 + i * 0.13 : -0.05 + i * 0.17;
      g.beginPath();
      g.moveTo(10, 131);
      g.quadraticCurveTo(10 + Math.cos(a) * 110, 131 + Math.sin(a) * 120, 10 + Math.cos(a) * 260, 131 + Math.sin(a) * 210);
      g.stroke();
    }
    g.restore();
  }
};
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) => {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const edge = (g: CanvasRenderingContext2D, shape: Point[], colour: string, wide: number) => {
  g.strokeStyle = colour;
  g.lineWidth = wide;
  trace(g, shape);
  g.stroke();
};
const eye = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  dot(g, x, y, r + 4, "#e8d6b4");
  dot(g, x, y, r + 2, "#d8641e");
  dot(g, x, y, r * 0.75, "#14101c");
  dot(g, x - 2, y - 2, r * 0.25, "#dfe8ff");
};

export const WINGS = {
  /** Plain tiger: tawny, black tips with a white bar, a rim of white dots. */
  tiger: wing((g, which) => {
    const shade = g.createLinearGradient(0, 130, 240, 90);
    shade.addColorStop(0, "#a8501a");
    shade.addColorStop(0.5, "#e07a22");
    shade.addColorStop(1, "#f09a3c");
    g.fillStyle = shade;
    g.fillRect(0, 0, 256, 256);
    if (which === "fore") {
      g.fillStyle = "#17100f";
      g.beginPath();
      g.moveTo(112, 0);
      g.lineTo(176, 92);
      g.lineTo(256, 80);
      g.lineTo(256, 0);
      g.fill();
      for (const [x, y, r] of [[150, 34, 9], [163, 50, 11], [177, 66, 10], [189, 80, 7], [212, 34, 4], [222, 50, 4]] as const) dot(g, x, y, r, "#fbf6ec");
      edge(g, FORE, "#17100f", 14);
    } else {
      edge(g, HIND, "#17100f", 26);
      for (let i = 0; i < 9; i++) dot(g, 70 + i * 15, 238 - Math.abs(i - 4) * 4 - Math.max(0, i - 4) * 9, 3, "#fbf6ec");
      for (const [x, y] of [[92, 168], [108, 182], [118, 162]] as const) dot(g, x, y, 5, "#17100f");
    }
  }),
  /** Blue pansy: black and cream in front, blue behind, two eyes on each. */
  pansy: wing((g, which) => {
    if (which === "fore") {
      const shade = g.createLinearGradient(0, 130, 240, 40);
      shade.addColorStop(0, "#0e1230");
      shade.addColorStop(0.55, "#141a3a");
      shade.addColorStop(1, "#8b7c70");
      g.fillStyle = shade;
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "#e9dfcc";
      g.lineWidth = 11;
      for (const [x, y] of [[140, 26], [182, 22]] as const) {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 18, y + 30, x + 14, y + 62);
        g.stroke();
      }
      dot(g, 88, 70, 6, "#d8641e");
      dot(g, 112, 56, 6, "#d8641e");
      eye(g, 172, 96, 8);
      eye(g, 214, 56, 6);
      edge(g, FORE, "#cbb9a0", 7);
    } else {
      const shade = g.createRadialGradient(20, 140, 10, 110, 180, 120);
      shade.addColorStop(0, "#0d1030");
      shade.addColorStop(0.4, "#1c46c8");
      shade.addColorStop(1, "#3f86f2");
      g.fillStyle = shade;
      g.fillRect(0, 0, 256, 256);
      eye(g, 104, 206, 10);
      eye(g, 158, 186, 9);
      edge(g, HIND, "#e6dccb", 12);
      edge(g, HIND, "#1a1426", 4);
    }
  }),
};

/** One wing lying flat, root on the body and tip along +z. */
export function wingSheet(size: number): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(size, size).translate(size / 2, 0, 0).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
}
