import * as T from "three";
import { fieldSamples, magnitude, ordinate } from "./iris-geometry";
import type { velocitySphere } from "./iris-sphere";

// Each field sample has two projections. Pick the nearest dot in screen
// space, then keep the same sample index while rotating or changing speed.
export function fieldProbe(root: T.Group, sphere: ReturnType<typeof velocitySphere>) {
  const points = fieldSamples.map(({ x, k }) => {
    const y = ordinate(x, k);
    return new T.Vector3(x, y, magnitude(x, y));
  });
  const probe = new T.Group();
  root.add(probe);
  const style = { transparent: true, depthTest: false, depthWrite: false };
  function reticle() {
    const mark = new T.Group();
    const edge = new T.Mesh(
      new T.CircleGeometry(0.032, 36),
      new T.MeshBasicMaterial({ ...style, color: 0x0d2133 }),
    );
    const rim = new T.Mesh(
      new T.RingGeometry(0.021, 0.029, 36),
      new T.MeshBasicMaterial({ ...style, color: 0xfff0a8 }),
    );
    const center = new T.Mesh(
      new T.CircleGeometry(0.009, 20),
      new T.MeshBasicMaterial({ ...style, color: 0xffffff }),
    );
    mark.add(edge, rim, center);
    mark.children.forEach((item, index) => {
      item.renderOrder = 16 + index;
    });
    probe.add(mark);
    return mark;
  }
  const origin = reticle(),
    destination = reticle();
  const line = new T.BufferGeometry();
  const xy = new T.BufferAttribute(new Float32Array(33 * 3), 3);
  line.setAttribute("position", xy);
  const lengths = new T.BufferAttribute(new Float32Array(xy.count), 1);
  line.setAttribute("lineDistance", lengths);
  const arc = new T.Line(
    line,
    new T.LineDashedMaterial({ ...style, color: 0xfff0ad, dashSize: 0.029, gapSize: 0.019 }),
  );
  arc.frustumCulled = false;
  arc.renderOrder = 15;
  probe.add(arc);
  const at = new T.Vector3();
  function surface(i: number, plane: T.Group, speed: number) {
    at.copy(points[i]);
    at.z = 0.004 + at.z * speed;
    return at.applyMatrix4(plane.matrixWorld);
  }
  function spatial(i: number) {
    return at.copy(sphere.anchors[i]).applyMatrix4(sphere.rotor.matrixWorld);
  }
  return {
    nearest(
      x: number,
      y: number,
      tolerance: number,
      plane: T.Group,
      speed: number,
      spatialView: boolean,
      planarView: boolean,
    ) {
      let candidate: number | null = null;
      const check = (v: T.Vector3, i: number) => {
        const distance = Math.hypot(x - v.x, y - v.y);
        if (distance < tolerance) {
          candidate = i;
          tolerance = distance;
        }
      };
      for (let i = 0; i < points.length; i++) {
        if (spatialView) check(spatial(i), i);
        if (planarView) check(surface(i, plane, speed), i);
      }
      return candidate;
    },
    draw(index: number | null, plane: T.Group, speed: number, showSphere: boolean, size: number) {
      probe.visible = index !== null && (showSphere || plane.visible);
      if (!probe.visible || index === null) return;
      sphere.rotor.updateWorldMatrix(true, false);
      plane.updateWorldMatrix(true, false);
      origin.visible = showSphere;
      destination.visible = plane.visible;
      origin.scale.setScalar(size);
      destination.scale.setScalar(size);
      const a = origin.position.copy(spatial(index));
      const b = destination.position.copy(surface(index, plane, speed));
      arc.visible = showSphere && plane.visible;
      if (!arc.visible) return;
      for (let j = 0; j < xy.count; j++) {
        const t = j / (xy.count - 1);
        const u = t * t * (3 - 2 * t);
        xy.setXYZ(
          j,
          T.MathUtils.lerp(a.x, b.x, t),
          T.MathUtils.lerp(a.y, b.y, u) + 0.075 * Math.sin(Math.PI * t),
          0,
        );
        if (j)
          lengths.setX(
            j,
            lengths.getX(j - 1) + Math.hypot(xy.getX(j) - xy.getX(j - 1), xy.getY(j) - xy.getY(j - 1)),
          );
      }
      xy.needsUpdate = true;
      lengths.needsUpdate = true;
    },
  };
}
