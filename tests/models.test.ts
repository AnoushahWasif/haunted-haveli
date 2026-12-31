import fs from "node:fs";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { unpack } from "../src/scene/models.ts";

const folder = new URL("../public/models/", import.meta.url);
const names = fs.readdirSync(folder).filter((f) => f.endsWith(".bin")).map((f) => f.slice(0, -4));
const read = (name: string) => {
  const bytes = fs.readFileSync(new URL(`${name}.bin`, folder));
  return unpack(new Uint8Array(bytes).buffer);
};

describe("model files", () => {
  it("has a picture for every shape", () => {
    expect(names).toHaveLength(12);
    for (const name of names) expect(fs.existsSync(new URL(`${name}.webp`, folder))).toBe(true);
  });

  it.each(names)("%s is whole and light enough for a phone", (name) => {
    const shape = read(name);
    const at = shape.getAttribute("position");
    const corners = Array.from(shape.getIndex()?.array ?? []);
    expect(corners.length % 3).toBe(0);
    expect(corners.length / 3).toBeGreaterThan(1000);
    expect(corners.length / 3).toBeLessThan(10_000);
    expect(corners.every((c) => c < at.count)).toBe(true);
    shape.computeBoundingBox();
    const size = shape.boundingBox?.getSize(new Vector3()) ?? new Vector3();
    expect(Math.max(...size.toArray())).toBeGreaterThan(0.3);
    expect(Math.max(...size.toArray())).toBeLessThan(1.6);
  });

  // A point that faces nowhere draws as a broken pixel, and the glow once spread one over the whole picture.
  it.each(names)("every point of %s faces somewhere", (name) => {
    const facing = read(name).getAttribute("normal");
    let least = 1;
    for (let i = 0; i < facing.count; i++) least = Math.min(least, Math.hypot(facing.getX(i), facing.getY(i), facing.getZ(i)));
    expect(least).toBeGreaterThan(0.9);
  });

  it("refuses a file that was cut short", () => {
    const bytes = new Uint8Array(fs.readFileSync(new URL("owlet.bin", folder)));
    expect(() => unpack(bytes.slice(0, 5000).buffer)).toThrow(RangeError);
  });
});
