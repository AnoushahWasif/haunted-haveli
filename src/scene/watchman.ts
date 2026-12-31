import * as THREE from "three";
import type { Guard } from "../night.ts";
import { GATE } from "./haveli.ts";
import { Kit, lathe } from "./kit.ts";
import { carving } from "./textures.ts";

/** What stands at the gate when a defence is on: a chowkidar, and barred doors for keys only. */
export class Watchman {
  readonly group = new THREE.Group();
  private readonly man: THREE.Group;
  private readonly doors: THREE.Group;

  constructor() {
    const solid = (color: string, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
    const cloth = solid("#a58a5c");
    const shawl = solid("#5d4a33");
    const skin = solid("#a8704a");
    const white = solid("#efe8d8");
    const dark = new THREE.MeshBasicMaterial({ color: "#1c1130" });
    const wood = solid("#5b3420");
    const brass = solid("#e0aa45", 0.35);

    const kit = new Kit();
    // shalwar kameez, shawl, pagri, moustache, lathi
    for (const x of [-0.17, 0.17]) {
      kit.add(lathe([[0.1, 0], [0.19, 0.3], [0.18, 0.7]], 10), white, x, 0.06, 0);
      kit.box(0.17, 0.1, 0.34, dark, x, 0.06, 0.06);
    }
    kit.add(lathe([[0.4, 0.5], [0.36, 0.9], [0.33, 1.35], [0.2, 1.52], [0, 1.54]], 14), cloth);
    kit.add(new THREE.TorusGeometry(0.27, 0.1, 7, 16), shawl, 0, 1.42, 0, Math.PI / 2);
    kit.box(0.2, 0.75, 0.08, shawl, 0.18, 1.08, 0.31, -0.08);
    kit.add(new THREE.SphereGeometry(0.21, 14, 12), skin, 0, 1.76, 0);
    for (const x of [-0.08, 0.08]) kit.add(new THREE.SphereGeometry(0.025, 7, 6), dark, x, 1.79, 0.195);
    kit.add(new THREE.TorusGeometry(0.075, 0.026, 6, 10, Math.PI), dark, -0.07, 1.66, 0.2);
    kit.add(new THREE.TorusGeometry(0.075, 0.026, 6, 10, Math.PI), dark, 0.07, 1.66, 0.2);
    for (let i = 0; i < 3; i++) kit.add(new THREE.TorusGeometry(0.2 - i * 0.035, 0.07, 7, 16), white, 0, 1.9 + i * 0.075, 0, Math.PI / 2 + (i - 1) * 0.12);
    kit.box(0.09, 0.26, 0.04, white, -0.1, 2.14, 0, 0, 0, 0.3);
    for (const x of [-1, 1]) kit.add(new THREE.CapsuleGeometry(0.085, 0.42, 4, 8), cloth, x * 0.38, 1.2, 0.12, -0.6, 0, x * 0.25);
    kit.add(new THREE.CylinderGeometry(0.032, 0.04, 2.2, 7), wood, 0.46, 1.1, 0.36);
    kit.add(lathe([[0, 0], [0.1, 0.02], [0.12, 0.14], [0.08, 0.26], [0.03, 0.3]], 8), new THREE.MeshBasicMaterial({ color: "#ffd98a" }), -0.46, 0.92, 0.42);
    this.man = kit.finish();
    // up on the thara, so he can be seen over the ghosts
    this.man.position.set(GATE.x + 2.42, 0.62, GATE.z + 1.4);
    this.man.rotation.y = 0.35;
    this.man.scale.setScalar(1.2);

    const panel = new THREE.MeshStandardMaterial({ map: carving(), roughness: 0.6 });
    for (const side of [-1, 1]) {
      kit.box(1.44, 3.05, 0.14, panel, side * 0.72, 1.55, 0);
      for (const y of [0.4, 1.15, 1.9, 2.65]) {
        kit.box(1.44, 0.13, 0.2, wood, side * 0.72, y, 0);
        for (let i = 0; i < 4; i++) kit.add(new THREE.ConeGeometry(0.055, 0.11, 6), brass, side * (0.2 + i * 0.35), y, 0.12, Math.PI / 2);
      }
    }
    kit.box(2.6, 0.2, 0.16, wood, 0, 1.52, 0.2);
    kit.box(0.5, 0.44, 0.2, brass, 0, 1.36, 0.36);
    kit.add(new THREE.TorusGeometry(0.18, 0.05, 7, 14, Math.PI), solid("#c5ccd6", 0.3), 0, 1.58, 0.36);
    kit.add(new THREE.CircleGeometry(0.06, 10), dark, 0, 1.38, 0.465);
    this.doors = kit.finish();
    this.doors.position.set(GATE.x, 0.05, GATE.z + 0.72);
    this.group.add(this.man, this.doors);
    this.show(null);
  }

  show(guard: Guard | null): void {
    this.man.visible = guard !== null;
    this.doors.visible = guard === "keys";
  }
}
