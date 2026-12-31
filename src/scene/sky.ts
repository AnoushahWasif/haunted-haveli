import * as THREE from "three";
import { seeded } from "./textures.ts";

/** The colour far things fade into. */
export const HAZE = "#1b2135";

/** A clear October night over a lit city: stars, a little cloud, a warm glow low down, the moon. */
export function nightSky(): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2D canvas");
  const random = seeded(99);
  const fade = g.createLinearGradient(0, 0, 0, h);
  for (const [at, colour] of [[0, "#060a18"], [0.3, "#0d1530"], [0.44, "#1f2a48"], [0.495, "#5a4a4c"], [0.51, HAZE], [1, "#15120f"]] as const) fade.addColorStop(at, colour);
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) {
    const up = random() ** 1.4;
    g.fillStyle = `rgb(${215 + random() * 40} ${222 + random() * 30} 255 / ${(0.15 + random() * 0.75) * (1 - up * 0.7)})`;
    const size = random() < 0.05 ? 2.4 : 1.2;
    g.fillRect(random() * w, up * h * 0.46, size, size);
  }
  for (let i = 0; i < 46; i++) {
    const x = random() * w;
    const y = h * (0.3 + random() * 0.17);
    const r = 60 + random() * 170;
    const cloud = g.createRadialGradient(0, 0, 0, 0, 0, r);
    cloud.addColorStop(0, "rgb(120 116 138 / .13)");
    cloud.addColorStop(1, "rgb(120 116 138 / 0)");
    g.save();
    g.translate(x, y);
    g.scale(1, 0.16);
    g.fillStyle = cloud;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  const [mx, my] = [w * 0.6, h * 0.2];
  const halo = g.createRadialGradient(mx, my, 6, mx, my, 130);
  halo.addColorStop(0, "rgb(214 224 255 / .55)");
  halo.addColorStop(0.2, "rgb(150 170 225 / .16)");
  halo.addColorStop(1, "rgb(150 170 225 / 0)");
  g.fillStyle = halo;
  g.fillRect(mx - 130, my - 130, 260, 260);
  g.fillStyle = "#f4f3ea";
  g.beginPath();
  g.arc(mx, my, 11, 0, Math.PI * 2);
  g.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
