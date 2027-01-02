import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { glow } from "../src/scene/look.ts";
import { within } from "../src/scene/wait.ts";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("waiting for the road", () => {
  it("gives up on work that never finishes", async () => {
    vi.useFakeTimers();
    let done = false;
    void within(1500, new Promise(() => undefined)).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(1400);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toBe(true);
  });

  it("doesn't wait the whole time when the work is done", async () => {
    await expect(within(60_000, Promise.resolve("ready"))).resolves.toBe("ready");
  });
});

describe("photographed surfaces", () => {
  const brick = () => new THREE.MeshStandardMaterial();

  it("swap in without asking for a new compile", async () => {
    vi.spyOn(THREE.TextureLoader.prototype, "loadAsync").mockImplementation(() => Promise.resolve(new THREE.Texture()));
    const { photographs, wear } = await import("../src/scene/surfaces.ts");
    const material = wear(brick(), "brick", 2);
    const { version, map, normalMap } = material;
    expect(map).not.toBeNull();
    expect(normalMap).not.toBeNull();
    await photographs();
    await Promise.resolve();
    expect(material.map).not.toBe(map);
    expect(material.normalMap).not.toBe(normalMap);
    expect(material.version).toBe(version);
  });

  it("keep the painted picture when the file doesn't come", async () => {
    vi.spyOn(THREE.TextureLoader.prototype, "loadAsync").mockRejectedValue(new Error("404"));
    const { photographs, wear } = await import("../src/scene/surfaces.ts");
    const painted = new THREE.Texture();
    const material = wear(new THREE.MeshStandardMaterial({ map: painted }), "brick", 2);
    await photographs();
    expect(material.map).toBe(painted);
  });
});

it("keeps broken pixels out of the glow", () => {
  // the check is put in by replacing a line of three.js, so a new version could drop it without a word
  expect(glow(new THREE.Vector2(64, 64)).materialHighPassFilter.fragmentShader).toContain("floatBitsToUint(texel)");
});
