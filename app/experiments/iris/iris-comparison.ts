import * as T from "three";
import { velocityField } from "./iris-flow";
import { sampleX, start, span } from "./iris-geometry";
import { velocitySphere } from "./iris-sphere";
import { fieldProbe } from "./iris-probe";
import { printMount, printTexture } from "./iris-optics";

export type Instrument = "velocity" | "trajectory" | "output";

// Both rows share the geometry, camera and noise seed. A single clock
// supplies the same orientation for the unmarked and protected inputs.
export async function compareFields(
  host: HTMLElement,
  onProgress: (step: number) => void,
  onMotion: (enabled: boolean) => void,
) {
  const canvas = document.createElement("canvas");
  const ink = await printTexture(true);
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) {
    ink.dispose();
    return;
  }
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  const plots = Array.from(host.querySelectorAll<HTMLElement>(".ix-instruments"));
  const scene = new T.Scene();
  const root = new T.Group();
  scene.add(root);
  const fields = [velocityField(root), velocityField(root)];
  // The full relief fits this orthographic frame over the entire
  // pitch and azimuth range, including the back edge at full speed.
  for (const field of fields) {
    field.group.scale.setScalar(1.045);
    field.group.position.set(0.03, -0.016, 0);
  }
  const volume = new T.Group();
  root.add(volume);
  const sphere = velocitySphere(volume);
  const probe = fieldProbe(root, sphere);
  let selected: number | null = null;
  volume.position.x = -1.38;
  const out = printMount(ink);
  root.add(out.group);
  out.group.scale.setScalar(0.718);
  out.group.position.set(1.42, 0.01, 0);
  out.group.rotation.set(-0.1, -0.33, -0.055);
  const camera = new T.OrthographicCamera(-1.95, 1.95, 0.5, -0.5, 0.1, 10);
  camera.position.z = 3;
  const shell = host.closest<HTMLElement>("[data-motion]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false,
    running = false,
    frame = 0,
    previous = 0;
  let step = 10,
    cooldown = 0;
  let yaw = 0,
    tilt = 0;
  const areas = plots.map(() => new T.Vector4());
  let detail: Instrument | null = null;
  function paint(now = performance.now()) {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || !host.clientWidth || renderer.getContext().isContextLost()) {
      previous = 0;
      return;
    }
    if (running) {
      const elapsed = previous ? Math.min(75, Math.max(0, now - previous)) : 0;
      previous = now;
      const before = Math.floor(step);
      step = Math.min(10, step + elapsed / 520);
      if (Math.floor(step) !== before) onProgress(Math.floor(step));
      if (step < 10) frame = requestAnimationFrame(paint);
      else running = false;
    }
    // Only the explicit run advances time. Manual input and reduced
    // motion expose the same snapshots without any idle movement.
    const clock = step * 0.52;
    const turn = 0.35 - 0.59 * Math.sin((Math.PI * step) / 10) + yaw;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    areas.forEach((rect, i) => {
      renderer.setViewport(rect);
      renderer.setScissor(rect);
      const cold = i ? cooldown : 0;
      const travel = (sampleX((step / 10) * (1 - cold)) - start) / span;
      sphere.update(cold, travel, turn, 0.2 + tilt);
      // Each relief caches its own arrow geometry while the camera turns.
      const field = fields[i];
      fields[1 - i].group.visible = false;
      field.group.rotation.set(-0.98 + 0.14 * tilt, -0.04, -0.37 + 0.24 * Math.tanh(turn));
      field.update(clock, 1, cold, travel, 1 - cold, 1);
      out.update(clock, 1, 1 - T.MathUtils.smoothstep(travel, 0.02, 1));
      volume.visible = !detail || detail === "velocity";
      field.group.visible = !detail || detail === "trajectory";
      out.group.visible = !detail || detail === "output";
      // Reframe the same instant of the same simulation for a close comparison.
      const subject = detail === "velocity" ? volume : detail === "output" ? out.group : field.group;
      const width = detail === "trajectory" ? 1.47 : detail === "output" ? 0.86 : 1;
      camera.position.x = detail ? subject.position.x : 0;
      camera.left = detail ? -width / 2 : -1.95;
      camera.right = -camera.left;
      camera.top = detail === "trajectory" ? 0.55 : detail ? width / 2 : 0.5;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      out.group.rotation.y = detail === "output" ? -0.33 + 0.5 * yaw : -0.33;
      out.group.rotation.x = detail === "output" ? -0.1 + tilt : -0.1;
      probe.draw(selected, field.group, 1 - cold, volume.visible, Math.max(0.94, 165 / rect.w));
      renderer.render(scene, camera);
    });
    if (!host.hasAttribute("data-relief")) host.setAttribute("data-relief", "");
  }
  const draw = () => paint();
  const resize = new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    const bounds = canvas.getBoundingClientRect();
    plots.forEach((plot, i) => {
      const rect = plot.getBoundingClientRect();
      areas[i].set(rect.left - bounds.left, bounds.bottom - rect.bottom, rect.width, rect.height);
    });
    paint();
  });
  resize.observe(host);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    paint();
  });
  view.observe(host);
  const preference = () => {
    const enabled = !reduce.matches && shell?.dataset.motion !== "paused";
    if (!enabled) running = false;
    onMotion(enabled);
    paint();
  };
  preference();
  const motion = new MutationObserver(preference);
  if (shell) motion.observe(shell, { attributes: true, attributeFilter: ["data-motion"] });
  reduce.addEventListener("change", preference);
  document.addEventListener("visibilitychange", draw);
  const lost = () => host.removeAttribute("data-relief");
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", draw);
  return {
    probe(index: number | null) {
      selected = index;
      paint();
    },
    pick(clientX: number, clientY: number) {
      for (const [i, plot] of plots.entries()) {
        const rect = plot.getBoundingClientRect();
        const x = (clientX - rect.left) / rect.width;
        const y = (clientY - rect.top) / rect.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) continue;
        const point = new T.Vector3(x * 2 - 1, 1 - 2 * y, 0).unproject(camera);
        const tolerance = Math.max(0.086, (20 * (camera.right - camera.left)) / rect.width);
        return probe.nearest(
          point.x,
          point.y,
          tolerance,
          fields[i].group,
          i ? 1 - cooldown : 1,
          !detail || detail === "velocity",
          !detail || detail === "trajectory",
        );
      }
      return null;
    },
    focus(instrument: Instrument | null) {
      detail = instrument;
      paint();
    },
    update(nextCooldown: number, nextStep: number, play: boolean) {
      if (running && play && cooldown === nextCooldown) return;
      if (!running || !play) step = nextStep;
      cooldown = nextCooldown;
      running = play;
      previous = 0;
      paint();
    },
    turn(dx: number, dy: number) {
      yaw = T.MathUtils.clamp(yaw + dx, -1.7, 1.7);
      tilt = T.MathUtils.clamp(tilt + dy, -0.48, 0.46);
      paint();
    },
    restore() {
      yaw = tilt = 0;
      paint();
    },
    dispose() {
      cancelAnimationFrame(frame);
      view.disconnect();
      motion.disconnect();
      reduce.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", draw);
      resize.disconnect();
      lost();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", draw);
      canvas.remove();
      ink.dispose();
      scene.traverse((node) => {
        if (node instanceof T.InstancedMesh) node.dispose();
        if (node instanceof T.Mesh || node instanceof T.Line) {
          node.geometry.dispose();
          node.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
