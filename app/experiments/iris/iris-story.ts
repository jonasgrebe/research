import * as T from "three";
import type { JourneyScene } from "../shared/journey-types";
import { label } from "../shared/story-tools";
import { velocityField } from "./iris-flow";
import { exampleCooldown, frostOnPrint, sampleX, start, span } from "./iris-geometry";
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
  const field = velocityField(root, true);
  const [ink, edited] = await Promise.all([printTexture(host, false), printTexture(host, true)]);
  const source = printMount(ink),
    foil = printMount(ink, true),
    output = printMount(edited);
  root.add(source.group, foil.group, output.group);
  const connect = leader(root);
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
    edit = note("Edit", "#ffdfbb");
  const signal = note("Watermark"),
    reference = note("Reference");
  const clean = note("No watermark"),
    protectedInput = note("With watermark");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const shell = host.closest<HTMLElement>("[data-motion]");
  let yaw = 0,
    tilt = 0,
    previous = -1,
    epoch = 0;
  let restart = false;
  let front = 0,
    fromFront = 0,
    travel = 0,
    fromTravel = 0,
    frost = 0,
    fromFrost = 0,
    switching = false;
  const point = new T.Vector3();
  return {
    scene,
    camera,
    replay() {
      if (previous >= 2) restart = true;
    },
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
      const t = progress * 4;
      const first = smooth(t, 0.12, 0.87),
        seal = smooth(t, 1.08, 1.92),
        flow = smooth(t, 2.1, 2.92),
        cooldown = smooth(t, 3.05, 3.9);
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
      const stage = t < 0.8 ? 0 : t < 2.6 ? 1 : t < 3.5 ? 2 : 3;
      const changed = stage !== previous || restart;
      if (changed) {
        epoch = time;
        switching = previous >= 2 && stage >= 2;
        fromFront = switching ? front : 0;
        fromTravel = switching ? travel : 0;
        fromFrost = switching ? frost : 0;
        restart = false;
      }
      // Ordinary pause freezes the exact frame, including a partial gust.
      // Only a new chapter selected while paused jumps to its result.
      if (reduced.matches || (changed && shell?.dataset.motion === "paused")) epoch = time - 10;
      previous = stage;
      const elapsed = time - epoch;
      const reveal = smooth(flow, 0.12, 0.88);
      const cover = smooth(intro, 0.06, 0.96);
      const alpha = cover + reveal;
      // Scroll selects a chapter. Its clock owns the entire changeover,
      // even when the reader stops just inside the new chapter.
      const reset = switching ? 0.22 : 0;
      const rewind = fromFront * 0.72;
      const breezeStart = reset + rewind;
      const breezeEnd = breezeStart + 2.45;
      const blowing = stage === 3 && elapsed > breezeStart;
      // Leave enough time over the central peaks for the eye to follow
      // the front. Ease mainly at the two margins outside the sheet.
      if (blowing) {
        const u = clamp((elapsed - breezeStart) / (breezeEnd - breezeStart), 0, 1);
        front = lerp(u, smooth(u, 0, 1), 0.32);
      } else {
        front = rewind > 0 ? fromFront * (1 - smooth(elapsed, reset, breezeStart)) : 0;
      }
      const cold = smooth(front, 0.1, 0.9);
      const cooledSpeed = 1 - exampleCooldown / 100;
      const cleanRun = stage === 2 ? clamp((elapsed - breezeStart - 0.24) / 4, 0, 1) : 0;
      const markedRun = stage === 3 ? clamp((elapsed - breezeEnd) / 4, 0, 1) : 0;
      // Fade the trace at the reset, keeping the print and seed visible.
      const leaving = elapsed < reset;
      const swap = switching
        ? leaving
          ? 1 - smooth(elapsed, 0, reset)
          : smooth(elapsed, reset, reset + 0.18)
        : 1;
      const modelTime =
        stage === 0 ? clamp(0.26 + elapsed / 6, 0, 1) : stage === 3 ? markedRun * cooledSpeed : cleanRun;
      travel = leaving ? fromTravel : (sampleX(modelTime) - start) / span;
      const chart = field.group;
      // Reserve space for the front edge of the relief as it turns.
      const size = (410 - 106 * wide) * intro + (305 - 51 * wide) * flow + 295 * (1 - intro - flow);
      chart.scale.setScalar(size);
      chart.position.set(
        6 * intro - 90 * flow,
        (9 - 5 * wide) * intro - (26 - 19 * cold) * flow - 62 * (1 - flow - intro),
        -28 - 158 * (1 - flow - intro),
      );
      chart.rotation.set(
        -0.91 - 0.07 * intro + 0.044 * Math.sin(time * 0.23) - 0.045 * cooldown,
        -0.05 + 0.06 * Math.sin(time * 0.17),
        -0.44 + 0.1 * flow + 0.05 * cooldown + 0.075 * Math.sin(time * 0.17),
      );
      field.update(time, alpha, cold, travel, cooledSpeed, swap, {
        front,
        blowing,
        referenceTravel: (sampleX(markedRun) - start) / span,
        markedRun,
      });
      chart.updateMatrix();
      sample.copy(field.pin.position).applyMatrix4(chart.matrix);
      noise(point.copy(field.start).applyMatrix4(chart.matrix), smooth(alpha, 0.55, 1), -32, -1);
      edit(point.copy(field.end).applyMatrix4(chart.matrix), smooth(cover, 0.58, 0.98), 33, 2);

      // Keep the original print in place while the watermark lifts away.
      const a = source.group,
        f = foil.group,
        b = output.group;
      const lift = seal * (1 - smooth(t, 2.01, 2.44));
      const paper = smooth(first, 0.26, 0.95) * (1 - smooth(t, 2.41, 2.65));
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
      reference(a.position, smooth(lift, 0.72, 1), -103 + 16 * wide, -72);
      signal(f.position, smooth(lift, 0.72, 1), 109 - 19 * wide, 22);

      // Keep the clean edit through the trace reset. A replay or a jump
      // from an unfinished Flow chapter first restores that same edit.
      if (stage === 3) {
        const remaining = fromFrost * (1 - smooth(elapsed, 0, breezeStart + 0.46));
        frost = lerp(remaining, 1, frostOnPrint(front));
      } else {
        frost = 1 - swap * smooth(travel, 0.02, 1);
      }
      const observe = smooth(flow, 0.32, 0.94);
      const altered = smooth(why, 0.19, 0.91);
      const outputSide = 164 - 23 * wide;
      b.position.set(145 + 49 * flow, -8 + (35 - 14 * wide) * flow, 0);
      b.scale.setScalar(lerp(224 - 20 * wide, outputSide, flow));
      b.rotation.set(-0.09, -0.27 + 0.036 * breath, -0.062 + 0.035 * flow);
      output.update(time, altered + observe, flow * frost, stage === 3 && blowing && front < 1);
      clean(b.position, stage === 2 ? observe : 0, outputSide * 0.5 + 26);
      protectedInput(b.position, stage === 3 ? observe : 0, outputSide * 0.5 + 26);
      b.updateMatrix();
      corner.set(-0.495, -0.1, 0).applyMatrix4(b.matrix);
      connect(sample, corner, observe * swap);
    },
  };
}
