import * as THREE from "three";

// Photographed surfaces from Poly Haven (CC0), shrunk for the web. Each one replaces the painted
// texture when it arrives, so the house shows at once and still works if a file doesn't load.
export type Surface = "brick" | "paving" | "terrace" | "plaster" | "wood" | "grass" | "earth" | "asphalt" | "sandstone";

const loader = new THREE.TextureLoader();
const loaded = new Map<string, Promise<THREE.Texture>>();

function load(file: string): Promise<THREE.Texture> {
  let texture = loaded.get(file);
  if (!texture) {
    texture = loader.loadAsync(`${import.meta.env.BASE_URL}surfaces/${file}.webp`);
    loaded.set(file, texture);
  }
  return texture;
}

/** Settles when every photograph asked for so far has arrived or failed. */
export const photographs = (): Promise<unknown> => Promise.allSettled(loaded.values());

const pixel = (r: number, g: number, b: number, colour = false) => {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
const white = pixel(255, 255, 255, true);
const flat = pixel(128, 128, 255);

/** `wide` is how many units one picture covers. */
export function wear(material: THREE.MeshStandardMaterial, surface: Surface, wide: number, depth = 1, colour?: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  // One-pixel stand-ins. A material that gains a picture later has to be compiled again, which
  // stops the page; one that only swaps pictures doesn't.
  material.map ??= white;
  material.normalMap = flat;
  material.bumpMap = null;
  const tile = (from: THREE.Texture) => {
    const t = from.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(1 / wide);
    t.anisotropy = 8;
    return t;
  };
  Promise.all([load(surface), load(`${surface}-n`)]).then(([picture, bumps]) => {
    material.map = tile(picture);
    material.map.colorSpace = THREE.SRGBColorSpace;
    material.normalMap = tile(bumps);
    material.normalScale.setScalar(depth);
    if (colour) material.color.set(colour);
  }, () => undefined); // the painted one stays
  return material;
}
