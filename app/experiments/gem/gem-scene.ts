import { createGemRelief } from "./gem-relief";
import * as THREE from "three";
import { generationDiagram } from "./gem-generation";
import { anchor, target, studentOnBoundary } from "./card-geometry.mjs";
import type { JourneyScene } from "../shared/journey-types";

type Point = { x: number; y: number };
const size = 4;
const position = (p: Point) => new THREE.Vector3(size * (p.x / 218 - 0.5), 0, size * (p.y / 218 - 0.5));
const teachers = [position(anchor), position(target)];
const colors = [0x9de6ff, 0xff9a81, 0xfff9e6];

function label(text: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 88;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0a1422dd";
  ctx.beginPath();
  ctx.roundRect(35, 5, 250, 78, 39);
  ctx.fill();
  ctx.font = "600 45px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, 160, 42);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }),
  );
  sprite.renderOrder = 10;
  return sprite;
}

export function createGemScene(host: HTMLElement): JourneyScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
  const { top, edge, uniforms } = createGemRelief();
  uniforms.anchor.value.set(teachers[0].x, teachers[0].z);
  uniforms.target.value.set(teachers[1].x, teachers[1].z);
  const plane = new THREE.Group();
  scene.add(top, edge, plane);
  const outline = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      [
        [-2, -2],
        [2, -2],
        [2, 2],
        [-2, 2],
      ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    ),
    new THREE.LineBasicMaterial({ color: 0xb1dcff, transparent: true, opacity: 0.43 }),
  );
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x688dbc, transparent: true, opacity: 0.135, depthWrite: false }),
  );
  plane.add(outline, glass);

  const student = position(studentOnBoundary(0.75));
  const origin = position({ x: 23, y: 171 });
  const steps = [...teachers, student].map((p, i) => {
    const ink = new THREE.MeshBasicMaterial({ color: colors[i] });
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 16), ink.clone());
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1, 8), ink);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.061, 0.155, 16), ink);
    const stem = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
      new THREE.LineDashedMaterial({
        color: colors[i],
        dashSize: 0.022,
        gapSize: 0.026,
        transparent: true,
        opacity: 0.72,
      }),
    );
    stem.computeLineDistances();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.009, 8, 128).rotateX(-Math.PI / 2), ink);
    ring.visible = i < 2;
    const tag = label(["Anchor", "Target", "Student"][i], "#" + colors[i].toString(16));
    scene.add(stem, pin, tag);
    plane.add(shaft, tip, ring);
    return { p, pin, shaft, tip, ring, stem, tag };
  });
  const start = new THREE.Mesh(
    new THREE.SphereGeometry(0.045),
    new THREE.MeshBasicMaterial({ color: 0xeff4ff }),
  );
  start.position.copy(origin);
  plane.add(start);
  const up = new THREE.Vector3(0, 1, 0),
    direction = new THREE.Vector3();
  const smooth = THREE.MathUtils.smoothstep;
  const aim = new THREE.Vector3();
  const inks = steps.map((s) => s.shaft.material);
  inks.forEach((ink) => {
    ink.transparent = true;
  });
  const projections = steps.map((s) => s.stem.material);
  const projection = new THREE.Vector3();
  const cameraRay = new THREE.Vector3();

  let orbit = 0,
    tilt = 0;
  const weight = host.querySelector<HTMLElement>(".jy-weight")!;
  const graph = new THREE.Group();
  graph.add(...scene.children);
  scene.add(graph, camera);
  const example = generationDiagram();
  camera.add(example.group);
  return {
    camera,
    scene,
    rotate(dx, dy) {
      orbit += dx;
      tilt = THREE.MathUtils.clamp(tilt + dy, -0.2, 0.35);
    },
    update(progress, time, aspect, x, y) {
      const chapter = progress * 4;
      const t = chapter < 2 ? chapter * 0.5 : chapter - 1;
      const enter = smooth(chapter, 0.04, 0.88);
      const leave = smooth(chapter, 1.12, 1.96);
      const why = enter - leave;
      const a = smooth(t, 0, 1),
        b = smooth(t, 1, 2),
        c = smooth(t, 2, 3);
      const flat = a - b;
      const eta = 0.78 + 0.77 * c;
      const value = why > 0.5 ? "Text → Image" : "η = " + eta.toFixed(2);
      if (weight.textContent !== value) weight.textContent = value;
      const lift = 0.72 * (1 - flat);
      const offset = 2.24 - 2.13 * flat;
      const drawing = 1 - smooth(t, 1.14, 1.62);
      uniforms.eta.value = eta;
      uniforms.lift.value = lift;
      uniforms.time.value = time;
      plane.position.y = offset;
      plane.visible = drawing > 0;
      outline.material.opacity = 0.4 * drawing;
      glass.material.opacity = 0.12 * drawing;
      start.visible = drawing > 0.15;
      inks.forEach((ink) => {
        ink.opacity = drawing;
      });
      projections.forEach((ink) => {
        ink.opacity = drawing * 0.82;
      });
      // Travel from the layered overview to a plan view, then down to the
      // relief. The horizon turns as the zero-loss region grows.
      const yaw = orbit - 0.61 + 0.62 * a + 0.66 * b - 1.6 * c + 0.065 * Math.sin(time * 0.49) + x * 0.16;
      const pitch = THREE.MathUtils.clamp(
        0.5 + 0.91 * flat - 0.035 * b + 0.41 * c + 0.025 * Math.cos(time * 0.47) - 0.1 * y + tilt,
        0.25,
        1.52,
      );
      const range = 1 / Math.tan((camera.fov * Math.PI) / 360);
      // Move close to the hinge between chapters, then reveal the full
      // relief from the opposite side. Each resting pose fits the frame.
      const dive = Math.sin(Math.PI * b) ** 4;
      const distance =
        range *
        Math.max((3.55 - 0.89 * flat - 0.25 * b) / aspect, 3.2 - 0.6 * flat - 0.4 * b + 0.4 * c) *
        (1 - 0.36 * dive);
      aim.set(0.14 * dive, 0.87 - 0.82 * flat - 0.39 * b - 0.28 * c, 0.2 * dive);
      camera.position
        .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
        .multiplyScalar(distance)
        .add(aim);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      // Pass the text-to-image diagram above the graph in camera space so that
      // orbiting the surface never brings it in front of the example.
      graph.visible = why < 0.999;
      graph.position
        .set(0, -Math.pow(why, 1.25) * (distance / range + 3.8), 0)
        .applyQuaternion(camera.quaternion);
      example.group.visible = why > 0;
      if (why > 0) {
        example.update(aspect, x, y, time, enter + leave - 1, orbit, tilt);
        example.group.position.set(0, Math.pow(1 - why, 1.25) * 6.1, -10);
      }
      if (!graph.visible) return;
      const width = host.clientWidth;
      for (const [i, { p, stem, ring, shaft, pin, tag, tip }] of steps.entries()) {
        const height = lift * Math.max(0, p.distanceTo(teachers[0]) - eta * p.distanceTo(teachers[1]));
        pin.position.copy(p);
        pin.position.y = height + 0.023;
        stem.position.copy(pin.position);
        stem.scale.y = Math.max(0, offset - height);
        stem.visible = plane.visible;
        direction.subVectors(p, origin);
        const length = direction.length();
        direction.normalize();
        shaft.scale.y = length - 0.14;
        shaft.position.copy(origin).addScaledVector(direction, shaft.scale.y / 2);
        shaft.quaternion.setFromUnitVectors(up, direction);
        tip.quaternion.copy(shaft.quaternion);
        tip.position.copy(p).addScaledVector(direction, -0.07);
        ring.position.copy(student);
        ring.scale.setScalar(Math.max(0.01, student.distanceTo(p)));
        tag.position.copy(p);
        tag.position.y = height + (offset - height) * drawing + 0.21;
        tag.position.x += i === 2 ? -0.72 : 0.42;
        tag.position.z += i === 0 ? 0.34 : i === 1 ? -0.22 : 0;
        tag.material.opacity = i === 2 ? smooth(t, 0.54, 0.88) * drawing : 1 - 0.93 * dive;
        tag.visible = tag.material.opacity > 0.01;
        const scale =
          (camera.position.distanceTo(tag.position) / range) * aspect * Math.min(0.171, 96 / width);
        tag.scale.set(scale * 2, scale * 0.55, 1);
        // Keep the text readable at both edges of the camera orbit.
        projection.copy(tag.position).project(camera);
        const limit = 1 - Math.min(0.31, 170 / width);
        cameraRay.copy(projection);
        cameraRay.x = THREE.MathUtils.clamp(cameraRay.x, -limit, limit);
        cameraRay.y = THREE.MathUtils.clamp(cameraRay.y, -0.89, 0.89);
        tag.position.copy(cameraRay.unproject(camera));
      }
    },
  };
}
