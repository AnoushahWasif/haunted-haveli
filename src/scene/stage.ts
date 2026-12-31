import * as THREE from "three";
import { buildHaveli } from "./haveli.ts";
import { seeded } from "./textures.ts";

export interface Stage {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  resize(): void;
}

const SKY = "#101838";

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.add(buildHaveli(), sky(), ...lighting());

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole house in view on a tall phone screen.
    const far = Math.max(1, 1.25 / camera.aspect);
    camera.position.set(33, 34, 49).multiplyScalar(far * 1.02);
    camera.lookAt(3.6, 4.6, 1);
    camera.updateProjectionMatrix();
  };
  resize();
  return { scene, camera, renderer, resize };
}

function lighting(): THREE.Light[] {
  const moon = new THREE.DirectionalLight("#b4c2ff", 2.3);
  moon.position.set(22, 36, 26);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.06;
  const lamp = (x: number, y: number, z: number, power: number, reach: number, colour = "#ff9d4a") => {
    const light = new THREE.PointLight(colour, power, reach, 1.7);
    light.position.set(x, y, z);
    return light;
  };
  return [
    new THREE.HemisphereLight("#7f8fe0", "#4a2a3a", 1.15),
    moon,
    lamp(-6, 2.6, -7.3, 26, 10),
    lamp(0.5, 2.6, -7.3, 26, 10),
    lamp(7, 2.6, -7.3, 26, 10),
    lamp(-9.4, 2.6, 0.6, 30, 11),
    lamp(9.4, 2.6, 0.6, 30, 11),
    lamp(0, 5.4, 1.6, 34, 17, "#ffc27a"),
    lamp(-3.6, 3, 11.4, 22, 9),
    lamp(0, 10, -4, 26, 14),
    lamp(8.8, 5.4, 12.8, 20, 10, "#ffd9a0"),
  ];
}

function sky(): THREE.Group {
  const group = new THREE.Group();
  const random = seeded(99);
  const at: number[] = [];
  for (let i = 0; i < 700; i++) {
    const a = random() * Math.PI * 2;
    const up = random() * 1.2 - 0.55;
    at.push(Math.cos(a) * 180, up * 150, Math.sin(a) * 180);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  group.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: "#dfe4ff", size: 1.5, sizeAttenuation: false })));
  return group;
}
