import { createArtworkLighting } from "./overview-lighting.js";

// Use the homepage camera's 600 × 330 coordinates, layer order and easing.
// Only the index owns this camera. Embedded cards get theirs from the host.
export function attachOverviewMotion(overview) {
  if (!overview || !window.IntersectionObserver) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const hover = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  // Read only the visible frames, once per scroll frame. The middle of the
  // viewport is a quiet band where the diagram returns to its original pose.
  const views = new Map();
  const cleanup = [];
  const controller = new AbortController();
  const { signal } = controller;
  const visible = new Set();
  let pending = 0;
  function measure() {
    pending = 0;
    if (motion.matches || document.hidden) return;
    for (const art of visible) {
      const { top, height } = art.getBoundingClientRect();
      // Reach full separation while the entire illustration is still visible.
      const distance = (2 * top + height - innerHeight) / Math.max(height, innerHeight - height);
      const t = Math.min(1, Math.max(0, (Math.abs(distance) - .09) / .91));
      views.get(art).scrollTo(Math.sign(distance) * t * (1.5 - .5 * t * t));
    }
  }
  function schedule() {
    if (!pending && visible.size && !motion.matches && !document.hidden) {
      pending = requestAnimationFrame(measure);
    }
  }
  const viewport = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else {
        visible.delete(target);
        views.get(target).reset();
      }
    }
    schedule();
  }, { rootMargin: "90px 0px" });
  window.addEventListener("scroll", schedule, { passive: true, signal });
  const resize = new ResizeObserver(schedule);
  resize.observe(overview);
  function refresh() {
    for (const art of visible) views.get(art).reset();
    schedule();
  }
  document.addEventListener("visibilitychange", refresh, { signal });
  motion.addEventListener("change", refresh, { signal });
  hover.addEventListener("change", refresh, { signal });

  function mountDepth(art, svg, slug) {
    let paint, awake = false;
    let x = 0, y = 0, lift = 0;
    let goalX = 0, goalY = 0, goalLift = 0;
    let request = 0, last = 0;
    let travel = 0, goalTravel = 0;

    function tick(now) {
      const t = 1 - Math.exp(-Math.min(now - last, 50) / (goalLift ? 72 : 105));
      last = now;
      x += (goalX - x) * t;
      y += (goalY - y) * t;
      lift += (goalLift - lift) * t;
      travel += (goalTravel - travel) * t;
      if (Math.max(Math.abs(x - goalX), Math.abs(y - goalY),
                   Math.abs(lift - goalLift), Math.abs(travel - goalTravel)) < .002) {
        x = goalX;
        y = goalY;
        lift = goalLift;
        travel = goalTravel;
        request = 0;
      } else {
        request = requestAnimationFrame(tick);
      }
      paint(x, y, lift, travel);
    }
    function aim(tx, ty, amount, scroll = goalTravel) {
      if (awake && goalX === tx && goalY === ty && goalLift === amount && goalTravel === scroll) return;
      paint ??= scene(svg, slug, cleanup);
      if (!paint) return;
      awake = true;
      goalX = tx;
      goalY = ty;
      goalLift = amount;
      goalTravel = scroll;
      if (request) return;
      last = performance.now();
      request = requestAnimationFrame(tick);
    }
    function follow(event) {
      if (motion.matches || !hover.matches || event.pointerType === "touch") return;
      const bounds = art.getBoundingClientRect();
      aim((event.clientX - bounds.left) * 2 / bounds.width - 1,
          (event.clientY - bounds.top) * 2 / bounds.height - 1, 1);
    }
    function scrollTo(progress) {
      aim(goalX, goalY, goalLift, progress);
    }
    function leave() {
      if (awake) aim(0, 0, 0);
    }
    function reset() {
      if (!awake) return;
      awake = false;
      cancelAnimationFrame(request);
      request = x = y = lift = goalX = goalY = goalLift = 0;
      travel = goalTravel = 0;
      paint(0, 0, 0, 0, false);
    }

    views.set(art, { scrollTo, reset });
    viewport.observe(art);
    art.addEventListener("pointermove", follow, { signal });
    art.addEventListener("pointerleave", leave, { signal });
    art.addEventListener("pointercancel", leave, { signal });
    window.addEventListener("blur", leave, { signal });
  }

  for (const art of overview.querySelectorAll("[data-artwork]")) {
    const svg = art.querySelector("svg.ax-art");
    if (svg) mountDepth(art, svg, art.dataset.artwork);
  }

  return () => {
    controller.abort();
    viewport.disconnect();
    resize.disconnect();
    cancelAnimationFrame(pending);
    for (const view of views.values()) view.reset();
    for (const dispose of cleanup) dispose();
  };
}

// Depth in the drawing's original paint order. Keep connected
// objects on the same plane unless their paths can follow both endpoints.
export const layouts = {
  gem: [".gd-rings-art", [-65, 65]],
  veto: [".ax-veto-art", [-35, 29, 0, -35, -35, -35, -35, 68]],
  "token-by-token": [".ax-tobac-art", [0, 0, -38, 40, 67]],
  iris: [".ax-iris-art", [34, -26, 22]],
  plw: [".ax-plw-art", [-68, 13, 69]],
  "fighting-fire-with-fire": [".ax-fire-art", [-43, 48]],
  obliviate: [".ax-obliviate-art", [-42, 0, 37]],
  "erased-but-not-forgotten": [".eeb-underprint", [-45, 37, 37, 37]],
};

function scene(svg, slug, cleanup) {
  if (!layouts[slug]) return;
  const [selector, depths] = layouts[slug];
  const root = svg.querySelector(selector);
  const groups = root?.querySelectorAll(":scope > g");
  // Updated diagrams may have a different composition. Leave those alone.
  if (groups?.length !== depths.length) return;
  const light = createArtworkLighting(svg, slug, root, groups, cleanup);
  const planes = [];
  function layer(node, z) {
    if (node && z) planes.push({ node, z });
  }
  groups.forEach((g, index) => layer(g, depths[index]));

  // Retain every original transform and animation. Translate the control
  // points along with their endpoints, including the moving light traces.
  const paths = [];
  function connect(nodes, from, to) {
    for (const node of nodes) {
      const d = node.getAttribute("d");
      const points = d?.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
      if (/^M[\d., -]+C[\d., -]+$/.test(d) && points?.length === 8) {
        paths.push({ node, d, points, from, to });
      }
    }
  }

  if (slug === "veto") {
    const [source, result] = root.querySelectorAll("mask[id$='-threads'] > rect[transform]");
    layer(source, depths[1]);
    layer(result, depths[0]);
    groups[2].querySelectorAll("circle").forEach(dot => layer(dot, depths[1]));
    connect(groups[2].querySelectorAll("path"), depths[1], depths[0]);
    // The sun recedes behind the skyline in the edited print.
    layer(groups[0].querySelector("g[clip-path] > circle"), -30);
  }
  if (slug === "token-by-token") {
    connect(groups[0].querySelectorAll("path"), depths[3], depths[2]);
    connect(groups[1].querySelectorAll("path"), depths[2], depths[4]);
    const phone = groups[2].querySelector(".ax-tobac-brand")?.parentElement;
    layer(phone, 26);
  }
  if (slug === "obliviate") {
    const routes = groups[1].querySelectorAll("path");
    connect([...routes].slice(0, 2), depths[0], 0);
    connect([...routes].slice(2), 0, depths[2]);
  }
  if (slug === "iris") {
    layer(root.querySelector(".ax-iris-film"), 18);
    // Add the viewer's angle to the rotating field's own uninterrupted clock.
    for (const arrow of root.querySelectorAll(".iris-index-vector")) {
      cleanup.push(() => {
        arrow.style.removeProperty("--cos-yaw");
        arrow.style.removeProperty("--sin-yaw");
      });
      arrow.style.setProperty("--cos-yaw", "cos(var(--iris-field-yaw) + var(--view-yaw, 0deg))");
      arrow.style.setProperty("--sin-yaw", "sin(var(--iris-field-yaw) + var(--view-yaw, 0deg))");
    }
  }
  // Orthographic yaw and pitch. Keeping the projection in vector space
  // avoids blurring the fine lettering when the camera moves.
  return (x, y, lift, travel, enabled = true) => {
    // Keep scroll legible under a stationary cursor. At the edges leave
    // room for the foreground and background to slide past each other.
    const active = lift || travel;
    const weight = 1 - .7 * Math.abs(travel);
    const yaw = -x * .215 * weight - travel * .14;
    const pitch = y * .14 * weight + travel * .30;
    const dx = Math.tan(yaw), dy = -Math.tan(pitch) / Math.cos(yaw) - .055 * lift;
    const zoom = 1 + .016 * lift - .055 * Math.abs(travel);
    root.style.transformOrigin = active ? "50% 50%" : "";
    root.style.transform = active
      ? `scale(${zoom}) matrix(${Math.cos(yaw)}, ${Math.sin(pitch)*Math.sin(yaw)}, 0, ${Math.cos(pitch)}, 0, 0)`
      : "";
    if (slug === "iris") root.style.setProperty("--view-yaw", active ? `${yaw * 1.6}rad` : "");
    light(x, y, lift, enabled);
    for (const { node, z } of planes) {
      node.style.translate = active ? `${dx * z}px ${dy * z}px` : "";
    }
    for (const { node, d, points, from, to } of paths) {
      const [ax, ay, bx, by, cx, cy, ex, ey] = points;
      const x1 = dx * from, y1 = dy * from, x2 = dx * to, y2 = dy * to;
      node.setAttribute("d", active
        ? `M${ax+x1} ${ay+y1} C${bx+x1} ${by+y1} ${cx+x2} ${cy+y2} ${ex+x2} ${ey+y2}`
        : d);
    }
  };
}
