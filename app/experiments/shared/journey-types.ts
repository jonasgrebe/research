import type { Scene, PerspectiveCamera } from "three";

export type JourneyScene = {
  scene: Scene;
  camera: PerspectiveCamera;
  update(progress: number, elapsed: number, aspect: number, pointerX: number, pointerY: number): void;
  rotate?(dx: number, dy: number): void;
  replay?(): void;
  dispose?(): void;
};
