import { createStage } from "./scene/stage.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#scene");
if (canvas) {
  const stage = createStage(canvas);
  const draw = () => stage.renderer.render(stage.scene, stage.camera);
  window.addEventListener("resize", () => {
    stage.resize();
    draw();
  });
  draw();
  if (import.meta.env.DEV) Object.assign(window, { stage, draw });
  document.documentElement.dataset.ready = "true";
}
