import * as THREE from "three";
import { createGemRelief } from "./gem-relief";
import { VELOCITY_UNIT } from "../../gem-loss-contours";

type Point = { x: number; y: number };
type Bounds = { low: number; high: number; samples: (Point & { loss: number })[] };
type Frame = { width: number; height: number };
type Settings = {
  points: { anchor: Point; target: Point };
  eta: number;
  clipAtZero: boolean;
};

// Use the same velocity units on both horizontal axes. The illustration's
// top, rim and skirt share the same coordinates and shader with the journey.
const SCALE = 1 / 250;
const WORLD_UNIT = VELOCITY_UNIT * SCALE;
const worldX = (v: number) => (v - 385) * SCALE;
const worldZ = (v: number) => (v - 190) * SCALE;
const velocity = (x: number, z: number) => ({ x: x / SCALE + 385, y: z / SCALE + 190 });

export function createReliefView(canvas: HTMLCanvasElement, onLost: () => void) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.debug.onShaderError = onLost;
  canvas.addEventListener("webglcontextlost", onLost);
  const scene = new THREE.Scene();
  const { top, edge, uniforms } = createGemRelief(1200 * SCALE, 800 * SCALE);
  scene.add(top, edge);
  const hitMesh = new THREE.Mesh(top.geometry.clone(), top.material);
  const raycaster = new THREE.Raycaster();
  let active = true;

  // Make a single immutable camera snapshot per render. The HTML/SVG labels,
  // hit testing and shader draw all consume the exact same projection.
  function view(yaw: number, elevation: number, frame: Frame, bounds: Bounds, vectors: boolean) {
    const { width, height } = frame;
    const gain = 1.65 / (bounds.high - bounds.low);
    const floor = bounds.low * gain - 0.14;
    const angle = new THREE.PerspectiveCamera(32, width / height, 0.05, 60);
    const outward = new THREE.Vector3(
      Math.sin(yaw) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(yaw) * Math.cos(elevation),
    );
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const up = new THREE.Vector3().crossVectors(outward, right);
    const focus = new THREE.Vector3(0, 0.5 * (bounds.high * gain + floor), 0);
    const range = 1 / Math.tan(THREE.MathUtils.degToRad(angle.fov / 2));
    let distance = 0;
    const delta = new THREE.Vector3();
    function include(x: number, y: number, z: number) {
      delta.set(x, y, z).sub(focus);
      const halfHeight = Math.max(Math.abs(delta.dot(right)) / angle.aspect, Math.abs(delta.dot(up)));
      distance = Math.max(distance, delta.dot(outward) + range * halfHeight);
    }
    for (const point of bounds.samples) include(worldX(point.x), point.loss * gain, worldZ(point.y));
    for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) include(x, floor, z);
    angle.position.copy(focus).addScaledVector(outward, distance * 1.095);
    angle.lookAt(focus);
    angle.updateMatrixWorld();

    // Center the projected relief itself. A camera aimed at the middle of
    // its bounding box leaves a large empty area over the zero plateau.
    // Include the lifted arrow tips at all admissible velocities so moving
    // the student cannot change the framing.
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    function fit(x: number, y: number, z: number) {
      const p = delta.set(x, y, z).project(angle);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    for (const point of bounds.samples) fit(worldX(point.x), point.loss * gain, worldZ(point.y));
    for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) fit(x, floor, z);
    const vectorLevel = bounds.high + 0.49 * (bounds.high - bounds.low);
    const plate = [
      { x: -65, y: -75 },
      { x: 845, y: -75 },
      { x: 845, y: 525 },
      { x: -65, y: 525 },
    ];
    if (vectors) for (const p of plate) fit(worldX(p.x), vectorLevel * gain, worldZ(p.y));
    const fitScale = Math.max((x1 - x0) / 1.68, (y1 - y0) / 1.74);
    angle.setViewOffset(
      width,
      height,
      ((1 + (x0 + x1) / 2 - fitScale) * width) / 2,
      ((1 - (y0 + y1) / 2 - fitScale) * height) / 2,
      width * fitScale,
      height * fitScale,
    );

    function project(point: Point, loss: number) {
      const value = new THREE.Vector3(worldX(point.x), loss * gain, worldZ(point.y)).project(angle);
      return { x: ((1 + value.x) * width) / 2, y: ((1 - value.y) * height) / 2, depth: -value.z };
    }

    function paint({ points, eta, clipAtZero }: Settings) {
      if (!active) return;
      const w = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (!w) return;
      const h = Math.round(w / angle.aspect);
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      uniforms.anchor.value.set(worldX(points.anchor.x), worldZ(points.anchor.y));
      uniforms.target.value.set(worldX(points.target.x), worldZ(points.target.y));
      uniforms.eta.value = eta;
      uniforms.clipped.value = clipAtZero;
      uniforms.lift.value = gain / WORLD_UNIT;
      uniforms.floorLevel.value = floor;
      // The light follows the orbit. Render only on interaction and resize.
      uniforms.time.value = yaw;
      renderer.render(scene, angle);
    }

    function pick(screen: Point, lossAt: (point: Point) => number) {
      // The shader displaces the mesh on the GPU. Mirror its vertices on
      // demand so Three can test the actual triangles, including ridges.
      const positions = hitMesh.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        const point = velocity(positions.getX(i), positions.getZ(i));
        positions.setY(i, lossAt(point) * gain);
      }
      hitMesh.geometry.computeBoundingSphere();
      raycaster.setFromCamera(
        new THREE.Vector2((2 * screen.x) / width - 1, 1 - (2 * screen.y) / height),
        angle,
      );
      const hit = raycaster.intersectObject(hitMesh, false)[0];
      if (!hit) return;
      const point = velocity(hit.point.x, hit.point.z);
      return { x: THREE.MathUtils.clamp(point.x, 0, 780), y: THREE.MathUtils.clamp(point.y, 0, 450) };
    }
    return { project, paint, pick, vectorLevel, plate };
  }

  return {
    view,
    dispose() {
      active = false;
      canvas.removeEventListener("webglcontextlost", onLost);
      top.geometry.dispose();
      edge.geometry.dispose();
      hitMesh.geometry.dispose();
      top.material.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}

export type ReliefView = NonNullable<ReturnType<typeof createReliefView>>;
