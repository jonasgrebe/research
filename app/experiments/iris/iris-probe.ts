import * as T from "three";
import { fieldSamples, magnitude, ordinate } from "./iris-geometry";

// Compare the same terrain sample in both runs, even as the view rotates.
export function fieldProbe(root: T.Group) {
  const points = fieldSamples.map(({ x, k }) => {
    const y = ordinate(x, k);
    return new T.Vector3(x, y, magnitude(x, y));
  });
  const probe = new T.Group();
  root.add(probe);
  const style = { transparent: true, depthTest: false, depthWrite: false };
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
  probe.add(edge, rim, center);
  probe.children.forEach((item, index) => {
    item.renderOrder = 16 + index;
  });
  const at = new T.Vector3();
  function surface(i: number, plane: T.Group, speed: number) {
    at.copy(points[i]);
    at.z = 0.004 + at.z * speed;
    return at.applyMatrix4(plane.matrixWorld);
  }
  return {
    nearest(x: number, y: number, tolerance: number, plane: T.Group, speed: number) {
      let candidate: number | null = null;
      for (let i = 0; i < points.length; i++) {
        const v = surface(i, plane, speed);
        const distance = Math.hypot(x - v.x, y - v.y);
        if (distance < tolerance) {
          candidate = i;
          tolerance = distance;
        }
      }
      return candidate;
    },
    draw(index: number | null, plane: T.Group, speed: number, size: number) {
      probe.visible = index !== null && plane.visible;
      if (!probe.visible || index === null) return;
      plane.updateWorldMatrix(true, false);
      probe.scale.setScalar(size);
      probe.position.copy(surface(index, plane, speed));
    },
  };
}
