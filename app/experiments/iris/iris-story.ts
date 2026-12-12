import * as T from "three";
import type { JourneyScene } from "../shared/journey-types";
import { label } from "../shared/story-tools";
import { velocityField } from "./iris-flow";
import { velocitySphere } from "./iris-sphere";
import { exampleCooldown, sampleX, start, span } from "./iris-geometry";
import { printMount, printTexture } from "./iris-optics";

const smooth = T.MathUtils.smoothstep;
const clamp = T.MathUtils.clamp;
const lerp = T.MathUtils.lerp;

// The print is an observation of the current latent sample. Its tether
// follows that sample, including when a protected run stays near noise.
function leader(root: T.Group) {
  const pos = new T.BufferAttribute(new Float32Array(6), 3);
  const lengths = new T.BufferAttribute(new Float32Array(2), 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", pos);
  geometry.setAttribute("lineDistance", lengths);
  const line = new T.Line(
    geometry,
    new T.LineDashedMaterial({
      color: 0xc9f0ff,
      dashSize: 4,
      gapSize: 5,
      transparent: true,
      depthWrite: false,
    }),
  );
  line.renderOrder = 10;
  line.frustumCulled = false;
  root.add(line);
  return (a: T.Vector3, b: T.Vector3, alpha: number) => {
    line.visible = alpha > 0.01;
    if (!line.visible) return;
    pos.setXYZ(0, a.x, a.y, a.z);
    pos.setXYZ(1, b.x, b.y, b.z);
    lengths.setX(1, a.distanceTo(b));
    lengths.needsUpdate = pos.needsUpdate = true;
    line.material.opacity = alpha * 0.83;
  };
}

export async function createIrisScene(host: HTMLElement): Promise<JourneyScene> {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 65, 3400);
  const root = new T.Group();
  scene.add(root);
  const field = velocityField(root);
  const volume = new T.Group();
  const sphere = velocitySphere(volume);
  root.add(volume);
  const [ink, edited] = await Promise.all([printTexture(false), printTexture(true)]);
  const source = printMount(ink),
    foil = printMount(ink, true),
    output = printMount(edited);
  root.add(source.group, foil.group, output.group);
  const connect = leader(root);
  const project = leader(root);
  const sample = new T.Vector3(),
    corner = new T.Vector3();
  function note(text: string, color = "#d7efff") {
    const tag = label(text, color, 17);
    const size = tag.scale.clone();
    root.add(tag);
    return (at: T.Vector3, alpha: number, dy: number, dx = 0) => {
      tag.visible = alpha > 0.01;
      if (!tag.visible) return;
      tag.material.opacity = alpha;
      tag.scale.copy(size).multiplyScalar(host.clientWidth < 500 ? 1.26 : 1);
      tag.position.set(at.x + dx, at.y + dy, at.z + 5);
    };
  }
  const noise = note("Noise"),
    edit = note("Edit", "#ffdfbb"),
    original = note("Original"),
    variation = note("Variation", "#ffdfbb");
  const signal = note("Watermark"),
    reference = note("Reference");
  const clean = note("No watermark"),
    protectedInput = note("With watermark");
  const vectors = note("3D velocity", "#ffe4c6"),
    path = note("2D trajectory", "#ffe4c6");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const shell = host.closest<HTMLElement>("[data-motion]");
  let yaw = 0,
    tilt = 0,
    previous = -1,
    epoch = 0;
  let previousT = -1;
  const point = new T.Vector3();
  return {
    scene,
    camera,
    dispose() {
      ink.dispose();
      edited.dispose();
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
    },
    rotate(dx, dy) {
      yaw = clamp(yaw + dx, -0.58, 0.58);
      tilt = clamp(tilt + dy, -0.27, 0.25);
    },
    update(progress, time, aspect, x, y) {
      const t = progress * 5;
      const first = smooth(t, 0.12, 0.87),
        seal = smooth(t, 1.08, 1.92),
        compare = smooth(t, 2.16, 2.91),
        flow = smooth(t, 3.1, 3.95),
        cooldown = smooth(t, 4.05, 4.9);
      const paired = compare - flow;
      const intro = 1 - first,
        why = first - seal;
      const wide = smooth(aspect, 1.05, 1.68);
      const height = Math.max(360, 615 / aspect);
      const range = height / (2 * Math.tan((14 * Math.PI) / 180));
      camera.position.set(x * 68, 15 + y * 36, range + 28);
      camera.lookAt(0, 0, 0);
      root.rotation.set(tilt, yaw, 0);

      // On entry, trace once and hold. On the second run, let the field
      // cool first. The same noise seed and request are used in each case.
      const stage = t < 0.8 ? 0 : t < 3.53 ? 1 : t < 4.5 ? 2 : 3;
      const changed = stage !== previous;
      if (changed) epoch = time;
      if (reduced.matches || (shell?.dataset.motion === "paused" && (changed || t !== previousT)))
        epoch = time - 10;
      previous = stage;
      previousT = t;
      const elapsed = time - epoch;
      const reveal = smooth(compare, 0.05, 0.78);
      const cover = smooth(intro, 0.06, 0.96);
      const alpha = cover + reveal;
      const cold = stage === 3 ? smooth(elapsed, 0, 1.6) * smooth(t, 4.5, 4.71) : 0;
      const cooledSpeed = 1 - exampleCooldown / 100;
      const speed = lerp(1, cooledSpeed, cold);
      const cleanRun = stage === 2 ? clamp((elapsed - 0.24) / 4, 0, 1) : 0;
      const markedRun = stage === 3 ? clamp((elapsed - 1.6) / 4, 0, 1) : 0;
      // Model time decreases linearly. A new run begins only once the
      // previous readout is out of sight, never by playing it backwards.
      const swap = 1 - smooth(t, 4.1, 4.48) + smooth(t, 4.51, 4.88);
      const modelTime =
        stage === 0 ? clamp(0.26 + elapsed / 6, 0, 1) : stage === 3 ? markedRun * cooledSpeed : cleanRun;
      const travel = (sampleX(modelTime) - start) / span;
      const chart = field.group;
      // Reserve space for the front edge of the relief as it turns.
      const size = (410 - 106 * wide) * intro + (305 - 51 * wide) * flow + 228 * (1 - intro - flow);
      chart.scale.setScalar(size);
      chart.position.set(
        6 * intro - 90 * flow + 127 * (1 - intro - flow),
        (9 - 5 * wide) * intro - (26 - 19 * cold) * flow - 5 * paired - 62 * (1 - compare - intro),
        -28 - 158 * (1 - compare - intro),
      );
      chart.rotation.set(
        -0.91 - 0.07 * intro + 0.044 * Math.sin(time * 0.23) - 0.045 * cooldown,
        -0.05 + 0.06 * Math.sin(time * 0.17),
        -0.44 + 0.1 * flow + 0.05 * cooldown + 0.075 * Math.sin(time * 0.17),
      );
      field.update(time, alpha, cold, travel, speed, swap);
      chart.updateMatrix();
      sample.copy(field.pin.position).applyMatrix4(chart.matrix);
      noise(point.copy(field.start).applyMatrix4(chart.matrix), smooth(cover + flow, 0.55, 1), -32, -1);
      edit(point.copy(field.end).applyMatrix4(chart.matrix), smooth(cover, 0.58, 0.98), 33, 2);

      // Locate the seed on both representations, then move the relief to
      // the left so the output can develop in the space it leaves behind.
      const scale = smooth(t, 2.46, 2.93) * (1 - smooth(t, 3.08, 3.7));
      const linked = smooth(scale, 0.58, 0.98);
      volume.visible = scale > 0.005;
      volume.position.set(-159 - 79 * flow, 11, -18 - 142 * (1 - scale));
      volume.scale.setScalar(250 * scale);
      if (volume.visible) {
        const seed = sphere.update(0, travel, 0.16 + 0.58 * Math.sin(0.47 * time), 0.18);
        root.worldToLocal(seed.getWorldPosition(point));
      }
      project(point, sample, linked);
      vectors(volume.position, linked, -150);
      path(chart.position, linked, -134);

      // Keep the original print in place while the watermark lifts away.
      const a = source.group,
        f = foil.group,
        b = output.group;
      const lift = seal * (1 - smooth(t, 2.01, 2.44));
      const paper = smooth(first, 0.26, 0.95) * (1 - smooth(t, 2.27, 2.57));
      const breath = Math.sin(time * 0.39);
      a.position.set(-143 + 73 * seal, -4 - 19 * seal, -14 - 41 * seal);
      a.rotation.set(-0.12 - 0.14 * seal, 0.23 + 0.24 * seal + 0.035 * breath, 0.065 - 0.18 * seal);
      a.scale.setScalar((224 + 16 * seal - 20 * wide) * (0.83 + 0.17 * paper));
      source.update(time, paper);
      f.position.copy(a.position);
      f.scale.copy(a.scale);
      f.rotation.copy(a.rotation);
      f.translateZ(3 + (0.92 + 0.04 * breath) * 113 * lift);
      f.position.x += 88 * lift;
      f.position.y += 19 * lift;
      foil.update(time, seal * paper * (0.25 + 0.75 * lift));
      original(a.position, smooth(why, 0.72, 1), 138 - 12 * wide);
      reference(a.position, smooth(lift, 0.72, 1), -103 + 16 * wide, -72);
      signal(f.position, smooth(lift, 0.72, 1), 109 - 19 * wide, 22);

      // The reference never turns into noise. Only the output print is
      // developed, and only in proportion to the actual distance traveled.
      const observe = smooth(flow, 0.68, 0.98) * swap;
      const altered = smooth(why, 0.19, 0.91);
      const outputSide = 164 - 23 * wide;
      b.position.set(145 + 49 * flow, -8 + (35 - 14 * wide) * flow, 0);
      b.scale.setScalar(lerp(224 - 20 * wide, outputSide, flow));
      b.rotation.set(-0.09, -0.27 + 0.036 * breath, -0.062 + 0.035 * flow);
      output.update(time, altered + observe, flow * (1 - smooth(travel, 0.02, 1)));
      variation(b.position, smooth(why, 0.72, 1), 138 - 12 * wide);
      clean(b.position, stage === 2 ? observe : 0, outputSide * 0.5 + 26);
      protectedInput(b.position, stage === 3 ? observe : 0, outputSide * 0.5 + 26);
      b.updateMatrix();
      corner.set(-0.495, -0.1, 0).applyMatrix4(b.matrix);
      connect(sample, corner, observe);
    },
  };
}
