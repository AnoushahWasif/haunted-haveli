import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/** A glow round the lamps. The blur would spread one broken pixel over the whole picture, so
 * those are left out of it. */
function glow(size: THREE.Vector2): UnrealBloomPass {
  const pass = new UnrealBloomPass(size, 0.2, 0.5, 1.1);
  const bright = pass.materialHighPassFilter;
  // isnan() would read better, but compilers on Windows drop it: they assume there are none
  const read = "vec4 texel = texture2D( tDiffuse, vUv );";
  bright.fragmentShader = bright.fragmentShader.replace(read, `${read}\nif (any(equal(floatBitsToUint(texel) & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0.0);`);
  return pass;
}

/** What a camera would add: soft dark corners where things meet, and a glow round the lamps.
 * Loaded after the first picture, and only where there's a graphics chip to spare. */
export class Look {
  private readonly composer: EffectComposer;
  private readonly first: RenderPass;
  private readonly corners: GTAOPass;
  private readonly glow: UnrealBloomPass;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    target.depthTexture = new THREE.DepthTexture(size.x, size.y);
    this.composer = new EffectComposer(renderer, target);
    this.composer.setPixelRatio(1); // sizes below are already in real pixels
    this.first = new RenderPass(scene, camera);
    // The depth is taken from the picture itself. Left alone, the pass draws the scene again in
    // one plain material, which turns every leaf card into a solid square.
    this.corners = new GTAOPass(scene, camera, size.x, size.y);
    this.corners.setGBuffer(this.composer.readBuffer.depthTexture ?? undefined);
    this.corners.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12 });
    this.corners.updatePdMaterial({ samples: 8, rings: 2, radius: 5 });
    this.composer.addPass(this.first);
    this.composer.addPass(this.corners);
    this.glow = glow(size.clone());
    this.composer.addPass(this.glow);
    this.composer.addPass(new OutputPass());
  }

  /** The picture the scene is drawn into before the effects. */
  get canvas(): THREE.WebGLRenderTarget {
    return this.composer.readBuffer;
  }

  /** Drop the effects but keep drawing the same way. Going back to drawing straight on the page
   * would compile every material again, a stop of seconds on a device that's already slow. */
  plain(): void {
    this.corners.enabled = this.glow.enabled = false;
  }

  setSize(w: number, h: number): void {
    this.composer.setSize(w, h);
  }

  render(scene: THREE.Scene): void {
    this.first.scene = scene;
    this.corners.scene = scene;
    this.composer.render();
  }
}
