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

/** `wide` is how many units one picture covers. */
export function wear(material: THREE.MeshStandardMaterial, surface: Surface, wide: number, depth = 1, colour?: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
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
    material.bumpMap = null;
    if (colour) material.color.set(colour);
    material.needsUpdate = true;
  }, () => undefined); // the painted one stays
  return material;
}
