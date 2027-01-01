import * as THREE from "three";

// Scans and models by other people, made small by tools/models. Credits are in the README and About.
export type ModelName =
  | "kite" | "owlet" | "hornbill" | "bat" | "leopard" | "monkey" | "porcupine" | "kalij" | "deer"
  | "bus" | "truck" | "qingqi";

export interface Model {
  /** About one unit long, facing +x. The bats hang down from zero. */
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

const loaded = new Map<ModelName, Promise<Model>>();
const four = (n: number) => Math.ceil(n / 4) * 4;

/** The shape file: two counts, the box it fits in, then places, directions, picture spots and corners. */
export function unpack(file: ArrayBuffer): THREE.BufferGeometry {
  const [count = 0, corners = 0] = new Uint32Array(file, 0, 2);
  const box = new Float32Array(file, 8, 6);
  let from = 32;
  const packed = new Uint16Array(file, from, count * 3);
  const normal = new Int8Array(file, (from += four(count * 6)), count * 3);
  const uv = new Uint16Array(file, (from += four(count * 3)), count * 2);
  const index = new Uint16Array(file, from + count * 4, corners);
  const at = new Float32Array(count * 3);
  for (let i = 0; i < at.length; i++) {
    const low = box[i % 3] ?? 0;
    at[i] = low + ((packed[i] ?? 0) / 65535) * ((box[(i % 3) + 3] ?? 0) - low);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(at, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3, true));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

/** Settles when every model asked for so far has arrived or failed. */
export const models = (): Promise<unknown> => Promise.allSettled(loaded.values());

async function fetchModel(name: ModelName): Promise<Model> {
  const path = `${import.meta.env.BASE_URL}models/${name}`;
  const [shape, map] = await Promise.all([
    fetch(`${path}.bin`).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.arrayBuffer();
    }),
    new THREE.TextureLoader().loadAsync(`${path}.webp`),
  ]);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // a little of its own light, or a brown bird is a black shape at night
  return { geometry: unpack(shape), material: new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.28 }) };
}

export function model(name: ModelName): Promise<Model> {
  let one = loaded.get(name);
  if (!one) loaded.set(name, (one = fetchModel(name)));
  return one;
}
