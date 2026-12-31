import * as THREE from "three";
import type { Act, Kind } from "../night.ts";
import { poseAt } from "../path.ts";
import type { Placed } from "../plan.ts";
import { lathe } from "./kit.ts";

export const COLOURS: Record<Kind, string> = {
  digger: "#ffd45e",
  giver: "#ff8fc4",
  locksmith: "#7fd8ff",
  wanderer: "#a5f5cb",
  through: "#c6a8ff",
  peeker: "#ffb48a",
  knocker: "#c9d8ff",
};

const wave = { value: 0 };

function shroud(): THREE.BufferGeometry {
  const outline = new THREE.SplineCurve(
    [[0.7, 0], [0.62, 0.3], [0.54, 0.7], [0.47, 1.1], [0.45, 1.45], [0.4, 1.78], [0.28, 2], [0.12, 2.1], [0, 2.12]].map(([x = 0, y = 0]) => new THREE.Vector2(x, y)),
  );
  const g = lathe(outline.getPoints(30).map((p): [number, number] => [Math.max(p.x, 0), p.y]), 72);
  // folds, as in a sheet: deep at the hem and gone by the shoulders
  const at = g.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const a = Math.atan2(z, x);
    const loose = THREE.MathUtils.clamp(1 - y / 1.7, 0, 1);
    const fold = 1 + loose * (0.09 * Math.sin(a * 9 + y * 1.3) + 0.05 * Math.sin(a * 5 - y * 2));
    at.setXYZ(i, x * fold, y - loose * loose * 0.05 * Math.sin(a * 9), z * fold);
  }
  g.computeVertexNormals();
  return g;
}

const shapes = {
  body: shroud(),
  arm: new THREE.CapsuleGeometry(0.12, 0.46, 4, 9).translate(0, -0.28, 0),
  eye: new THREE.SphereGeometry(0.085, 10, 8).scale(1, 1.35, 0.6),
  mouth: new THREE.SphereGeometry(0.085, 10, 8).scale(1, 1.4, 0.5),
  stick: new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6),
  blade: new THREE.BoxGeometry(0.36, 0.44, 0.05),
  // jharoo: the short hand broom
  broom: lathe([[0.04, 0], [0.06, -0.3], [0.2, -0.85], [0, -0.86]], 9),
  box: new THREE.BoxGeometry(0.62, 0.46, 0.5),
  lid: new THREE.BoxGeometry(0.68, 0.1, 0.56),
  lantern: lathe([[0, 0], [0.13, 0.02], [0.16, 0.18], [0.11, 0.34], [0.04, 0.4]], 8),
  shackle: new THREE.TorusGeometry(0.13, 0.035, 6, 12, Math.PI),
  lockBody: new THREE.BoxGeometry(0.36, 0.3, 0.12),
  flower: new THREE.IcosahedronGeometry(0.075, 0),
  glow: new THREE.CircleGeometry(1.5, 24).rotateX(-Math.PI / 2),
  touch: new THREE.CylinderGeometry(0.95, 0.95, 2.6, 8).translate(0, 1.2, 0),
};

const solid = (color: string, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...more });

const surfaces = {
  ink: new THREE.MeshBasicMaterial({ color: "#1c1130" }),
  wood: solid("#7a4b2a"),
  steel: solid("#b9c3d2", { metalness: 0.5, roughness: 0.35 }),
  brass: solid("#e0aa45", { metalness: 0.6, roughness: 0.35 }),
  straw: solid("#d8b36a"),
  curse: solid("#6b2f86", { emissive: "#8a32c4", emissiveIntensity: 0.55 }),
  flame: new THREE.MeshBasicMaterial({ color: "#ffd98a" }),
  marigold: new THREE.MeshBasicMaterial({ color: "#ff9c24" }),
  hidden: new THREE.MeshBasicMaterial({ visible: false }),
};

function glowTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgb(255 255 255 / .85)");
    fade.addColorStop(0.4, "rgb(255 255 255 / .3)");
    fade.addColorStop(1, "rgb(255 255 255 / 0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

class Figure {
  readonly root = new THREE.Group();
  private readonly lean = new THREE.Group();
  private readonly cloth: THREE.MeshStandardMaterial;
  private readonly light: THREE.MeshBasicMaterial;
  private readonly arms: [THREE.Mesh, THREE.Mesh];
  private readonly tools: Record<"shovel" | "broom" | "box" | "lantern" | "lock", THREE.Group>;

  private placed: Placed;

  constructor(placed: Placed, glow: THREE.Texture) {
    this.placed = placed;
    const { ghost, index } = placed;
    const colour = COLOURS[ghost.kind];
    this.cloth = new THREE.MeshStandardMaterial({
      color: colour,
      emissive: colour,
      emissiveIntensity: 0.3,
      transparent: true,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    this.cloth.onBeforeCompile = (shader) => {
      shader.uniforms.wave = wave;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float wave;\nvarying float vHigh;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vHigh = position.y;
          float hem = 1.0 - smoothstep(0.0, 0.9, position.y);
          float around = atan(position.z, position.x);
          transformed.y += hem * hem * sin(around * 6.0 + wave * 2.4) * 0.15;
          transformed.xz *= 1.0 + hem * 0.07 * sin(around * 3.0 - wave * 1.7);`,
        );
    };
    // thin in the middle and bright round the edge, the way light catches a veil
    const edge = this.cloth.onBeforeCompile;
    this.cloth.onBeforeCompile = (shader, renderer) => {
      edge(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.6);
        outgoingLight += emissive * rim * 1.1;
        diffuseColor.a *= mix(0.72, 1.0, rim) * smoothstep(-0.1, 0.5, vHigh);
        #include <opaque_fragment>`,
      ).replace("#include <common>", "#include <common>\nvarying float vHigh;");
    };
    this.light = new THREE.MeshBasicMaterial({
      color: colour, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const put = (geometry: THREE.BufferGeometry, material: THREE.Material, to: THREE.Object3D, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      to.add(mesh);
      return mesh;
    };
    put(shapes.body, this.cloth, this.lean).castShadow = true;
    for (const side of [-1, 1]) {
      put(shapes.eye, surfaces.ink, this.lean, side * 0.17, 1.6, 0.42);
    }
    put(shapes.mouth, surfaces.ink, this.lean, 0, 1.36, 0.485);
    this.arms = [-1, 1].map((side) => {
      const arm = put(shapes.arm, this.cloth, this.lean, side * 0.5, 1.3, 0.12);
      arm.rotation.set(-0.7, 0, side * 0.35);
      return arm;
    }) as [THREE.Mesh, THREE.Mesh];

    const tool = (x: number, y: number, z: number) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.visible = false;
      this.lean.add(group);
      return group;
    };
    const shovel = tool(0.55, 0.95, 0.5);
    put(shapes.stick, surfaces.wood, shovel);
    put(shapes.blade, surfaces.steel, shovel, 0, -0.92);
    const broom = tool(0.5, 0.95, 0.5);
    put(shapes.broom, surfaces.straw, broom);
    const box = tool(0, 0.85, 0.72);
    put(shapes.box, surfaces.curse, box);
    put(shapes.lid, surfaces.brass, box, 0, 0.27);
    const lantern = tool(0.58, 0.72, 0.42);
    put(shapes.lantern, surfaces.flame, lantern);
    put(shapes.shackle, surfaces.brass, lantern, 0, 0.36);
    const lock = tool(0, 1, 0.72);
    put(shapes.lockBody, surfaces.brass, lock);
    put(shapes.shackle, surfaces.steel, lock, 0, 0.15);
    this.tools = { shovel, broom, box, lantern, lock };

    // Someone who came on an earlier night gets a garland, like any regular guest.
    if (ghost.before) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const dip = Math.max(Math.sin(a), 0);
        put(shapes.flower, surfaces.marigold, this.lean, Math.cos(a) * 0.52, 1.2 - dip * 0.34, Math.sin(a) * 0.52 + dip * 0.05);
      }
    }
    const touch = put(shapes.touch, surfaces.hidden, this.root);
    touch.userData.ghost = index;
    const pool = put(shapes.glow, this.light, this.root, 0, 0.06);
    pool.renderOrder = 1;
    this.root.add(this.lean);
    this.root.scale.setScalar(1.12);
  }

  update(placed: Placed, t: number, seconds: number, still: boolean, picked: boolean): void {
    this.placed = placed;
    const pose = poseAt(this.placed, t);
    const beat = still ? 0 : seconds + this.placed.index * 1.7;
    const { ghost } = this.placed;
    this.root.position.set(pose.x, 0.12, pose.z);
    this.root.rotation.y = pose.turn;
    this.lean.position.y = 0.12 + Math.sin(beat * 1.8) * 0.09;
    this.lean.rotation.set(pose.act ? 0 : 0.16, 0, Math.sin(beat * 1.1) * 0.04);
    this.cloth.opacity = 0.9 * pose.fade;
    this.cloth.emissiveIntensity = picked ? 0.6 : 0.3;
    this.light.opacity = pose.fade * (picked ? 0.75 : 0.42);
    // Eyes, tools and flowers aren't see-through, so they come and go with the fade.
    this.lean.visible = pose.fade > 0.04;

    const did = (act: Act) => pose.done.includes(act);
    const will = (act: Act) => ghost.acts.includes(act) && !did(act);
    const { shovel, broom, box, lantern, lock } = this.tools;
    broom.visible = pose.act === "sweep";
    lock.visible = pose.act === "lock";
    shovel.visible = ghost.acts.includes("dig") && !will("box") && !broom.visible && !lock.visible;
    box.visible = will("box") && did("enter") && !lock.visible && !broom.visible;
    lantern.visible = pose.act === "look" && !box.visible && !shovel.visible;

    const [left, right] = this.arms;
    let leftSwing = -0.7;
    let rightSwing = -0.7;
    if (pose.act === "knock") rightSwing = -1.9 + Math.max(Math.sin(beat * 9), -0.2) * 0.35;
    if (pose.act === "look") this.lean.rotation.y = Math.sin(beat * 1.3) * 0.8;
    if (pose.act === "sweep") {
      broom.rotation.set(-0.35, 0, Math.sin(beat * 6) * 0.55);
      this.lean.rotation.x = 0.3;
    }
    if (pose.act === "lock") {
      leftSwing = rightSwing = -1.35;
      lock.rotation.z = Math.sin(beat * 5) * 0.35;
    }
    if (pose.act === "dig") {
      const push = Math.sin(beat * 4.2);
      this.lean.rotation.x = 0.18 + push * 0.16;
      shovel.rotation.set(0.35 + push * 0.4, 0, 0);
      leftSwing = rightSwing = -1.1 + push * 0.3;
    } else {
      shovel.rotation.set(-0.2, 0, -0.25);
    }
    if (box.visible) leftSwing = rightSwing = -1.35;
    left.rotation.x = leftSwing;
    right.rotation.x = rightSwing;
  }

  dispose(): void {
    this.cloth.dispose();
    this.light.dispose();
  }
}

/** Every ghost now on stage. */
export class Ghosts {
  readonly group = new THREE.Group();
  private readonly figures = new Map<number, Figure>();
  private readonly glow = glowTexture();

  update(here: readonly Placed[], t: number, seconds: number, still: boolean, picked: number | null): void {
    wave.value = still ? 0 : seconds;
    const present = new Set(here.map((p) => p.index));
    for (const [index, figure] of this.figures) {
      if (present.has(index)) continue;
      this.group.remove(figure.root);
      figure.dispose();
      this.figures.delete(index);
    }
    for (const placed of here) {
      let figure = this.figures.get(placed.index);
      if (!figure) {
        figure = new Figure(placed, this.glow);
        this.figures.set(placed.index, figure);
        this.group.add(figure.root);
      }
      figure.update(placed, t, seconds, still, picked === placed.index);
    }
  }

  clear(): void {
    this.update([], 0, 0, true, null);
  }

  /** The ghost under a point on the screen, if any. */
  at(ray: THREE.Raycaster): number | null {
    const hits = ray.intersectObjects([...this.figures.values()].map((f) => f.root), true);
    const hit = hits.find((h) => typeof h.object.userData.ghost === "number");
    return hit ? (hit.object.userData.ghost as number) : null;
  }

  headOf(index: number, to: THREE.Vector3): THREE.Vector3 | null {
    const figure = this.figures.get(index);
    return figure ? to.copy(figure.root.position).setY(2.95) : null;
  }
}
