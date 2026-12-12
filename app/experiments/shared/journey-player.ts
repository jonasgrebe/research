import { WebGLRenderer, Mesh, Texture } from "three";
import type { JourneyScene } from "./journey-types";
import type { Study } from "./journey";

function release(model: JourneyScene) {
  model.dispose?.();
  const used = new Set<{ dispose(): void }>();
  model.scene.traverse((obj) => {
    if (!("geometry" in obj)) return;
    const mesh = obj as Mesh;
    used.add(mesh.geometry);
    for (const mat of [mesh.material].flat()) {
      used.add(mat);
      for (const value of Object.values(mat)) if (value instanceof Texture) used.add(value);
    }
  });
  used.forEach((resource) => resource.dispose());
}

export async function mountJourney(
  root: HTMLElement,
  host: HTMLElement,
  study: Study,
  createScene: (host: HTMLElement) => JourneyScene | Promise<JourneyScene>,
  cancelled: () => boolean,
) {
  const view = host.querySelector<HTMLElement>(".jy-world")!;
  const pin = root.querySelector<HTMLElement>(".jy-pin")!;
  const words = root.querySelector<HTMLElement>(".jy-words")!;
  const rail = root.querySelector<HTMLElement>(".jy-strip")!;
  const shell = root.closest<HTMLElement>("[data-motion]")!;
  const header = shell.querySelector("header")!;
  const leaves = Array.from(words.querySelectorAll<HTMLElement>(".jy-leaf"));
  const stops = Array.from(rail.querySelectorAll("button"));
  const lastStep = stops.length - 1;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  // Match the chapter controls in journey.css, including phones in landscape.
  const tapThrough = matchMedia("(max-width: 800px), (pointer: coarse)");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!context) return;
  const model = await createScene(host);
  if (cancelled()) {
    release(model);
    return;
  }
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const { scene, camera } = model;
  view.append(canvas);
  const listeners = new AbortController();
  const opts = { signal: listeners.signal, passive: true };
  let ready = false;
  let frame = 0,
    last = 0,
    elapsed = 0,
    progress = 0,
    active = 0;
  let visible = true,
    track = false,
    aspect = 1;
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0;

  const response = study === "iris" ? 7 : 15;
  // Give the two trajectories one extra span together after Cooldown.
  // The earlier chapters keep their spacing and native scroll behavior.
  const segments = lastStep + (study === "iris" ? 1 : 0);
  if (study === "iris") root.style.setProperty("--jy-segments", String(segments));
  function select(index: number) {
    if (active === index) return;
    active = index;
    if (study === "plw") host.toggleAttribute("data-chat", index === 1 || index === 2);
    leaves.forEach((leaf, i) => {
      leaf.inert = index !== i;
      leaf.dataset.current = String(i === index);
      if (i === index) stops[i].setAttribute("aria-current", "step");
      else stops[i].removeAttribute("aria-current");
    });
  }
  const headerHeight = () => header.getBoundingClientRect().height;
  const run = () => ((root.offsetHeight - pin.offsetHeight) * lastStep) / segments;
  const awake = () => visible && !document.hidden && !cancelled();
  let reduced = media.matches;
  const paused = () => reduced || shell.dataset.motion === "paused";
  function wake() {
    if (!frame && awake()) frame = requestAnimationFrame(tick);
  }
  function tick(now: number) {
    frame = 0;
    if (!awake()) return;
    // Keep the native scroll position authoritative, including reverse scroll
    // and browser history. No wheel/touch interception or scroll snapping.
    const delta = Math.min((now - last) / 1000, 0.06);
    last = now;
    const still = paused();
    const target = track
      ? Math.min(1, Math.max(0, (headerHeight() - root.getBoundingClientRect().top) / run()))
      : active / lastStep;
    const distance = target - progress;
    progress =
      Math.abs(distance) < 0.0002 || still ? target : progress + distance * (1 - Math.exp(-delta * response));
    if (track) select(Math.round(progress * lastStep));
    if (!still) {
      elapsed += delta;
      x += (tx - x) * (1 - Math.exp(-delta * 5));
      y += (ty - y) * (1 - Math.exp(-delta * 5));
    }
    model.update(progress, elapsed, aspect, x, y);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      root.setAttribute("data-ready", "");
    }
    if (!still) wake();
  }
  function resize() {
    // A deep link can already be in view by the time the scene loads.
    // Preserve the reader's position below the figure as it gains or loses its track.
    const { top, bottom: previousEnd } = root.getBoundingClientRect();
    const wasReading = previousEnd <= headerHeight() + 60;
    const wasPinned = track && top <= headerHeight() + 1 && previousEnd >= headerHeight() + pin.offsetHeight - 1;
    root.style.setProperty("--jy-nav", headerHeight() + "px");
    const available = window.innerHeight - headerHeight() - rail.offsetHeight;
    // Mobile browser chrome can change height mid-swipe. Keep the chapter
    // selected by the reader independent of available height on touch devices.
    track = !tapThrough.matches && !reduced && available >= words.offsetHeight && window.innerHeight >= 580;
    root.toggleAttribute("data-track", track);
    if (wasReading) {
      const shift = root.getBoundingClientRect().bottom - previousEnd;
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
    } else if (wasPinned && !track) {
      // When reduced motion removes the track, keep the selected chapter in view.
      progress = active / lastStep;
      window.scrollBy({ top: root.getBoundingClientRect().top - headerHeight(), behavior: "instant" });
    }
    const { clientWidth: w, clientHeight: h } = host;
    aspect = w / Math.max(h, 1);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    wake();
  }
  stops.forEach((button, i) =>
    button.addEventListener(
      "click",
      () => {
        if (active === i && !paused()) model.replay?.();
        if (track) {
          const top =
            window.scrollY + root.getBoundingClientRect().top - headerHeight() + (run() * i) / lastStep;
          // A jump over several chapters should not race through each
          // intervening figure and caption. Keep adjacent steps continuous.
          const skip = Math.abs(i - active) > 1;
          if (skip) progress = i / lastStep;
          window.scrollTo({ top, behavior: paused() || skip ? "instant" : "smooth" });
          wake();
        } else {
          // Animate adjacent chapters, but never play through skipped scenes.
          if (Math.abs(i - progress * lastStep) > 1.01 || paused()) progress = i / lastStep;
          select(i);
          wake();
        }
      },
      opts,
    ),
  );

  const rotate = model.rotate;
  if (rotate) {
    // Keep vertical touch scrolling native on every interactive figure.
    view.tabIndex = 0;
    let lastX = 0,
      lastY = 0;
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      },
      opts,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (!canvas.hasPointerCapture(e.pointerId)) return;
        rotate((lastX - e.clientX) * 0.009, (lastY - e.clientY) * 0.005);
        lastX = e.clientX;
        lastY = e.clientY;
        wake();
      },
      opts,
    );
    view.addEventListener(
      "keydown",
      (e) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        rotate(
          e.key === "ArrowLeft" ? -0.15 : e.key === "ArrowRight" ? 0.15 : 0,
          e.key === "ArrowUp" ? 0.07 : e.key === "ArrowDown" ? -0.07 : 0,
        );
        wake();
      },
      { signal: listeners.signal },
    );
  }
  pin.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch" || paused()) return;
      tx = (e.clientX * 2) / innerWidth - 1;
      ty = (e.clientY * 2) / innerHeight - 1;
    },
    opts,
  );
  pin.addEventListener(
    "pointerleave",
    () => {
      tx = 0;
      ty = 0;
    },
    opts,
  );
  document.addEventListener("visibilitychange", wake, opts);
  window.addEventListener("resize", resize, opts);
  window.addEventListener("scroll", wake, opts);
  media.addEventListener("change", (event) => {
    reduced = event.matches;
    resize();
  }, opts);
  tapThrough.addEventListener("change", resize, opts);
  const motion = new MutationObserver(wake);
  motion.observe(shell, { attributes: true, attributeFilter: ["data-motion"] });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  observer.observe(pin);
  const size = new ResizeObserver(resize);
  size.observe(host);
  size.observe(words);
  resize();

  function destroy() {
    if (listeners.signal.aborted) return;
    listeners.abort();
    view.removeAttribute("tabindex");
    observer.disconnect();
    size.disconnect();
    motion.disconnect();
    cancelAnimationFrame(frame);
    select(0);
    root.removeAttribute("data-ready");
    root.removeAttribute("data-track");
    canvas.remove();
    release(model);
    renderer.dispose();
  }
  canvas.addEventListener("webglcontextlost", destroy, opts);
  return destroy;
}
