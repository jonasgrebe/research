import * as T from "three";
import { label, type Story } from "../shared/story-tools";
import { windPlate } from "./iris-flow";

const ice = "#9ce3ff";
const white = "#e3f7ff";
const smooth = T.MathUtils.smoothstep;

// Magnify the otherwise imperceptible signal as a second print. Thin
// registration lines tie all four corners back to the same photograph.
function registration(root: T.Group) {
  const pos = new T.BufferAttribute(new Float32Array(24), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", pos);
  const lengths = new T.BufferAttribute(new Float32Array(8), 1);
  geometry.setAttribute("lineDistance", lengths);
  const lines = new T.LineSegments(
    geometry,
    new T.LineDashedMaterial({
      color: ice,
      dashSize: 4,
      gapSize: 5,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  lines.renderOrder = 12;
  lines.frustumCulled = false;
  root.add(lines);
  const pt = new T.Vector3(),
    a = new T.Vector3();
  return (photo: T.Object3D, film: T.Object3D, amount: number) => {
    lines.visible = amount > 0.02;
    if (!lines.visible) return;
    photo.updateMatrix();
    film.updateMatrix();
    let i = 0;
    for (const x of [-0.46, 0.46])
      for (const y of [-0.46, 0.46]) {
        for (const obj of [photo, film]) {
          pt.set(x, y, 0).applyMatrix4(obj.matrix);
          if (obj === photo) a.copy(pt);
          lengths.setX(i, a.distanceTo(pt));
          pos.setXYZ(i++, pt.x, pt.y, pt.z);
        }
      }
    pos.needsUpdate = true;
    lengths.needsUpdate = true;
    lines.material.opacity = amount * 0.74;
  };
}

export const irisStory: Story = ({ root, prints, host }) => {
  const [day, film, night] = prints;
  const join = registration(root);
  const fields = [windPlate(), windPlate()];
  for (const field of fields) root.add(field.group);
  const ink = night.material;
  const noisy = new T.Mesh(
    night.geometry,
    new T.ShaderMaterial({
      vertexShader: ink.vertexShader,
      fragmentShader: ink.fragmentShader,
      defines: ink.defines,
      transparent: true,
      depthWrite: false,
      uniforms: { ...ink.uniforms, snow: { value: 1 }, opacity: { value: 0 } },
    }),
  );
  noisy.renderOrder = night.renderOrder;
  root.add(noisy);

  function note(text: string, color = white) {
    const tag = label(text, color, host.clientWidth < 500 ? 21 : 18);
    root.add(tag);
    return (x: number, y: number, alpha: number, z = 12) => {
      tag.visible = alpha > 0.01;
      tag.material.opacity = alpha;
      tag.position.set(x, y, z);
    };
  }
  const moving = note("Unmarked"),
    cold = note("Watermarked", ice);
  const original = note("Original"),
    edit = note("Night edit");
  const source = note("Photo"),
    mark = note("Watermark", ice);
  const clean = note("Unmarked"),
    sealed = note("Watermarked", ice);
  const running = note("Flow continues"),
    stalled = note("Flow stalls", ice);
  const motion = host.closest<HTMLElement>("[data-motion]")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let began: number | undefined;
  return (t, time, aspect) => {
    // Rest at each chapter so a reader can stop slightly before or after a
    // marker. The two conditions differ only by the mark, never by the clock.
    const start = smooth(t, 0.13, 0.87);
    const seal = smooth(t, 1.13, 1.87);
    const response = smooth(t, 2.13, 2.87);
    const finish = smooth(t, 3.09, 3.91);
    const cover = 1 - start,
      why = start - seal,
      layer = seal - response,
      velocity = smooth(response, 0.28, 1);
    const pulse = Math.sin(0.24 * time);
    const wide = smooth(aspect, 1.13, 1.65);
    const rise = 95 - 22 * wide;
    const coverSize = 264 - 45 * wide;

    // A single, shared sampling clock links both fields to their outputs.
    // Trigger once on entering the result and hold. Navigating away lets
    // the reader replay the experiment without an automatic loop.
    if (t <= 3.14) began = undefined;
    else if (t >= 3.42 && began === undefined) {
      began = motion.dataset.motion === "paused" ? time - 3.8 : time;
    }
    if (reduced.matches && began !== undefined) began = time - 3.8;
    const run = began === undefined ? 0 : smooth(time - began, 0, 3.8);
    const lower = 102 - 13 * wide;

    // Project the same sample and the same lattice in both fields.
    // The sample's trajectory has the same direction as the denoising
    // steps, with only a short residual displacement for the marked input.
    fields.forEach(({ group, update }, i) => {
      const side = i * 2 - 1;
      const weight = velocity + cover;
      group.scale.setScalar(213 + cover * (coverSize - 213) - (15 + 14 * wide) * finish);
      group.position.set(
        side * (135 - cover * 87),
        -8 - side * rise * cover - lower * finish,
        -8 + side * 26 * cover + 27 * finish,
      );
      group.rotation.set(
        -0.77 - 0.26 * cover + 0.019 * pulse - 0.39 * finish,
        0,
        -0.26 - 0.1 * cover + 0.14 * finish,
      );
      update(time, i, weight, run, smooth(finish, 0.12, 0.54));
    });
    const textIn = smooth(cover, 0.62, 0.97);
    moving(158, rise, textIn);
    cold(-168, -rise, textIn);
    const tilt = -0.1 - 0.73 * layer;
    const size = 218 + 42 * layer;
    day.position.set(-135 * why - 26 * layer, -10 - 52 * layer, -32 * layer);
    day.rotation.set(tilt, 0.25 * why - 0.12 * layer, 0.066 * why - 0.36 * layer);
    day.scale.setScalar(size);
    day.visible = start - response > 0.001;
    day.material.uniforms.opacity.value = smooth(start, 0.28, 1) * (1 - smooth(response, 0, 0.67));
    film.visible = layer > 0.001;
    film.position.copy(day.position);
    film.position.z += (109 + 11 * pulse) * layer;
    film.position.x += 47 * layer;
    film.position.y += 119 * layer;
    film.rotation.copy(day.rotation);
    film.scale.copy(day.scale);
    film.material.uniforms.opacity.value = layer * day.material.uniforms.opacity.value;
    join(day, film, film.material.uniforms.opacity.value);
    original(-135, 122, smooth(why, 0.57, 0.97));
    edit(135, 122, smooth(why, 0.57, 0.97));
    source(-158, -97, smooth(layer, 0.58, 0.97));
    mark(139, 118, smooth(layer, 0.58, 0.97), 45);

    // The same noise realization appears in both prints. Only the sample
    // following the original field travels far enough to resolve an edit.
    const outputs = smooth(finish, 0.32, 0.95);
    const side = t < 2 ? 1 : -1;
    const y = (61 - 19 * wide) * finish - 7;
    const width = 218 - (24 + 31 * wide) * finish;
    night.visible = why + outputs > 0.001;
    night.scale.setScalar(width);
    night.position.set(135 * side, y, -16 * finish);
    night.rotation.set(-0.1, -0.25 * side, -0.064 * side);
    night.material.uniforms.opacity.value = why * smooth(start, 0.28, 1) + outputs;
    night.material.uniforms.snow.value = side === 1 ? 0 : 1 - run;
    noisy.visible = outputs > 0.001;
    noisy.scale.setScalar(width);
    noisy.position.set(135, y, -16 * finish);
    noisy.rotation.set(-0.1, -0.25, -0.064);
    noisy.material.uniforms.opacity.value = outputs;
    const paired = smooth(response, 0.5, 0.95);
    const above = 124 + (48 - 31 * wide) * finish;
    clean(-135, above, paired);
    sealed(135, above, paired);
    const fieldText = smooth(velocity, 0.49, 0.95) * (1 - smooth(finish, 0, 0.42));
    running(-135, -140, fieldText);
    stalled(135, -140, fieldText);
  };
};
