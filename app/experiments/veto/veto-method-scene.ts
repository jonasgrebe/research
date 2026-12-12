import * as T from "three";
import { makeTerrain } from "./veto-terrain";
import { attention, dispersed, focused, loadPrints, mount, print } from "./veto-prints";

// Read the same contact prints as the introduction. At this scale the reader
// can lift the diagram off the reference to inspect both layers separately.
export async function mountAttention(host: HTMLElement, state: { protected: boolean; lift: number }) {
  const page = host.closest<HTMLElement>(".veto-experiment")!;
  const canvas = host.querySelector("canvas")!;
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const textures = await loadPrints(page.querySelector<SVGSVGElement>(".vx-card-illustration")!);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 50);
  const source = print(textures[0]),
    output = print(textures[1], textures[2]);
  const portrait = mount(source),
    street = mount(output);
  const veil = print(textures[3], textures[3], true);
  const field = makeTerrain();
  const key = new T.DirectionalLight(0xfffce7, 2.45);
  key.position.set(-2, 4, 4);
  const { bundle, paths } = attention();
  portrait.add(veil, field);
  scene.add(portrait, street, bundle, key, new T.HemisphereLight(0xeefff2, 0x537965, 1.3));
  const outlines = new T.EdgesGeometry(new T.PlaneGeometry(2, 2));
  const rim = new T.LineSegments(
    outlines,
    new T.LineBasicMaterial({ color: 0xb8ffdc, transparent: true, opacity: 0.65 }),
  );
  field.add(rim);
  // Fine registration marks keep the lifted sheet tied to the image.
  const posts = new T.BufferGeometry();
  posts.setFromPoints(
    [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [new T.Vector3(x, y, 0), new T.Vector3(x, y, 1)])),
  );
  const guides = new T.LineSegments(
    posts,
    new T.LineDashedMaterial({
      color: 0xb8ffdc,
      transparent: true,
      opacity: 0.48,
      dashSize: 0.05,
      gapSize: 0.036,
    }),
  );
  guides.computeLineDistances();
  portrait.add(guides);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  let yaw = 0,
    pitch = 0,
    clock = 0,
    last = 0,
    frame = 0,
    visible = false;
  let spread = Number(state.protected);
  const clamp = T.MathUtils.clamp;
  const onScreen = () => visible && !document.hidden && !events.signal.aborted;
  function wake() {
    if (!frame && onScreen()) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (!onScreen()) return;
    const still = media.matches || page.dataset.motion === "paused";
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (!still) clock += dt;
    const delta = Number(state.protected) - spread;
    spread += still || Math.abs(delta) < 0.0003 ? delta : delta * (1 - Math.exp(-dt * 5.8));
    const lift = state.lift;
    const turn = yaw + 0.032 * Math.sin(clock * 0.57);
    portrait.position.set(-1.43, -0.23 * lift, 0);
    portrait.rotation.set(-0.69 - 0.33 * lift + pitch, 0.105 + turn, -0.265);
    street.position.set(1.48, 0, 0);
    street.rotation.set(-0.18 + pitch * 0.78, -0.32 + turn, 0.08);
    street.scale.setScalar(0.91);
    const level = 0.012 + lift * 0.48;
    field.position.z = level;
    field.material.uniforms.amount.value = 0.91;
    field.material.uniforms.time.value = clock;
    field.material.uniforms.spread.value = spread;
    rim.position.z = 0.036;
    guides.scale.z = level + 0.036;
    guides.visible = lift > 0.04;
    veil.position.z = level * 0.53;
    veil.material.uniforms.opacity.value = spread;
    const glint = 1.48 * Math.sin(clock * 0.61 - 0.95);
    veil.material.uniforms.light.value = glint;
    source.material.uniforms.light.value = glint - 0.2;
    output.material.uniforms.light.value = glint - 0.55;
    output.material.uniforms.reveal.value = spread;
    output.material.uniforms.focus.value = 0.4 * (1 - spread);
    portrait.updateMatrixWorld();
    street.updateMatrixWorld();
    paths.forEach(({ ring, query, uniforms }, i) => {
      const [x, y] = focused[i % 4],
        [u, v] = dispersed[i];
      const start = uniforms.start.value,
        end = uniforms.end.value;
      // Keep the dispersed rings just above the raised, protected surface.
      start.set(T.MathUtils.lerp(x, u, spread), T.MathUtils.lerp(y, v, spread), level + 0.06 + 0.26 * spread);
      portrait.localToWorld(start);
      end.set(-0.78 + 0.1 * Math.sin((i % 4) * 3.8), 0.63 - 0.408 * (i % 4), 0.014);
      street.localToWorld(end);
      ring.position.copy(start);
      ring.quaternion.copy(portrait.quaternion);
      query.position.copy(end);
      query.visible = i < 4;
      query.quaternion.copy(street.quaternion);
      uniforms.phase.value = ((clock * 0.38 + i * 0.147) % 1) * 1.6 - 0.3;
      uniforms.strength.value = 0.83 - 0.25 * spread;
    });
    renderer.render(scene, camera);
    host.dataset.drawn = "";
    if (!still) wake();
  }
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.position.set(0, 0.035, Math.max(6.6, 11.67 / camera.aspect + 0.73));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1600 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    wake();
  }
  function rotate(x: number, y: number) {
    yaw = clamp(yaw + x, -0.48, 0.46);
    pitch = clamp(pitch + y, -0.29, 0.36);
    wake();
  }
  let x = 0,
    y = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      x = e.clientX;
      y = e.clientY;
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      rotate((e.clientX - x) * 0.008, (e.clientY - y) * 0.007);
      x = e.clientX;
      y = e.clientY;
    },
    options,
  );
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (!["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown", "Home"].includes(e.key)) return;
      e.preventDefault();
      if (e.key === "Home") {
        yaw = pitch = 0;
        wake();
        return;
      }
      rotate(
        e.key === "ArrowLeft" ? -0.08 : e.key === "ArrowRight" ? 0.08 : 0,
        e.key === "ArrowUp" ? -0.08 : e.key === "ArrowDown" ? 0.08 : 0,
      );
    },
    options,
  );
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  const resize = new ResizeObserver(size);
  const motion = new MutationObserver(wake);
  viewport.observe(host);
  resize.observe(host);
  motion.observe(page, { attributes: true, attributeFilter: ["data-motion"] });
  document.addEventListener("visibilitychange", wake, options);
  media.addEventListener("change", wake, options);
  function destroy() {
    if (events.signal.aborted) return;
    events.abort();
    cancelAnimationFrame(frame);
    viewport.disconnect();
    resize.disconnect();
    motion.disconnect();
    delete host.dataset.drawn;
    for (const t of textures) t.dispose();
    const resources = new Set<{ dispose(): void }>();
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.LineSegments) {
        resources.add(obj.geometry);
        for (const m of [obj.material].flat()) resources.add(m);
      }
    });
    for (const item of resources) item.dispose();
    renderer.dispose();
  }
  canvas.addEventListener("webglcontextlost", destroy, options);
  size();
  return { wake, destroy };
}
