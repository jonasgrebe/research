import * as T from "three";
import { breezeSkew, breezeSpan, fieldGain, magnitude } from "./iris-geometry";

// A single draw call for the flurries. Each strand has a fixed lane and
// lifetime relative to the front, so pausing or replaying is deterministic.
export function coldBreeze(group: T.Group) {
  const segments = 14;
  const seed = (i: number) => (Math.sin(i * 78.233) * 43758.5453) % 1;
  const random = (i: number) => Math.abs(seed(i + 1));
  const strands = Array.from({ length: 108 }, (_, i) => {
    const thread = i % 4 === 0;
    return {
      y: random(i * 6) - 0.5,
      lift: 0.025 + 0.158 * random(i * 6 + 1),
      phase: 6.28 * random(i * 6 + 2),
      lag: random(i * 6 + 3),
      width: thread ? 0.0026 : 0.0037,
      length: thread ? 0.14 + 0.25 * random(i * 6 + 4) : 0.009 + 0.034 * random(i * 6 + 4),
      opacity: thread ? 0.42 : 0.73,
      rate: 1.15 + random(i * 6 + 5),
    };
  });
  const geometry = new T.BufferGeometry();
  const count = strands.length * (segments + 1) * 2;
  const xyz = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const rgba = new T.BufferAttribute(new Float32Array(count * 4), 4);
  geometry.setAttribute("position", xyz);
  geometry.setAttribute("color", rgba);
  const indices = [];
  for (let i = 0; i < count; i += 2) {
    if ((i / 2) % (segments + 1) < segments) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  geometry.setIndex(indices);
  const silk = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  });
  silk.forceSinglePass = true;
  const gust = new T.Mesh(geometry, silk);
  gust.frustumCulled = false;
  gust.renderOrder = 6;
  group.add(gust);
  const smooth = T.MathUtils.smoothstep;
  return (front: number, strength: number, opacity: number) => {
    gust.visible = front > 0 && front < 1 && opacity > 0;
    if (!gust.visible) return;
    silk.opacity = opacity * smooth(front, 0.03, 0.19) * (1 - smooth(front, 0.79, 0.99));
    let i = 0;
    for (const strand of strands) {
      // Strands catch up with the gust, then fade as they overtake it.
      const age = (front * strand.rate + strand.lag) % 1;
      const light = strand.opacity * Math.sin(Math.PI * age) ** 2;
      const head = (front - 0.5) / breezeSpan - strand.y * breezeSkew + 0.56 * (age - 0.46);
      for (let j = 0; j <= segments; j++) {
        const u = j / segments;
        const x = head - (1 - u) * strand.length;
        const wave = 7 * x + 3 * strand.y - front * 5 + strand.phase;
        const y = strand.y + 0.033 * Math.sin(wave) + 0.125 * x;
        // The air curls over the ridge and trails off above the cooled plane.
        const ridge = magnitude(x, y);
        const z =
          strand.lift + ridge * (0.5 + 0.5 * fieldGain(x, y, strength, front)) + 0.028 * Math.cos(wave);
        const taper = Math.sin(Math.PI * u);
        const softEdge = 1 - smooth(Math.max(Math.abs(x), Math.abs(y)), 0.47, 0.6);
        for (const side of [-1, 1]) {
          xyz.setXYZ(i, x, y, z + side * strand.width * Math.sqrt(taper));
          rgba.setXYZW(i++, 0.42, 0.84, 1, light * taper * softEdge);
        }
      }
    }
    xyz.needsUpdate = rgba.needsUpdate = true;
  };
}
