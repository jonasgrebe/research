// Reflections run on the illustration's clock. Pointer motion can tilt the
// artwork and shift its shadow, but cannot steer or restart a passing glint.
export function createArtworkLighting(svg, slug, root, groups, cleanup) {
  function element(tag, attributes = {}) {
    const node = svg.ownerDocument.createElementNS(svg.namespaceURI, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  const toggles = [];
  const responses = [];
  function animate(node, animation, clock) {
    toggles.push(enabled => {
      if (!enabled) return animation.remove();
      // On re-entry the local SVG clock may have paused while CSS kept going.
      // Rejoin the illustration's current cycle without restarting it.
      if (clock) {
        const driver = svg.getAnimations?.({ subtree: true }).find(a => a.animationName === clock);
        if (driver?.currentTime != null) {
          animation.setAttribute("begin", (svg.getCurrentTime() - driver.currentTime / 1000) + "s");
        }
      }
      node.append(animation);
    });
  }

  // One pass, then rest beyond the edge. The return happens out of sight.
  function sweep(node, period, start, end, from, to, clock) {
    if (!node) return;
    const attr = node.localName === "linearGradient" ? "gradientTransform" : "transform";
    if (node.hasAttribute(attr)) return;
    animate(node, element("animateTransform", {
      attributeName: attr, type: "translate", dur: period + "s",
      values: [from, from, to, to].map(x => x + " 0").join(";"),
      keyTimes: [0, start, end, 1].join(";"), repeatCount: "indefinite",
      calcMode: "spline", keySplines: "0 0 1 1;.32 .08 .55 .96;0 0 1 1"
    }), clock);
  }

  function duringMotion(node, attribute, value) {
    const original = node.getAttribute(attribute);
    toggles.push(enabled => {
      if (!enabled && original == null) node.removeAttribute(attribute);
      else node.setAttribute(attribute, enabled ? value : original);
    });
  }

  // These prints have their own timed glint. Clear the competing corner
  // streaks and keep the bright edge aligned with the film's diagonal.
  function nativeGlint(stripe, glint, ink, x, width, run, height, top = 0) {
    const corner = root.querySelector(stripe);
    const flash = root.querySelector(glint);
    const gradient = root.querySelector(ink);
    if (!flash || !gradient) return;
    if (corner) duringMotion(corner, "opacity", 0);
    const skew = run / (width + run);
    duringMotion(flash, "d", `M${x} ${top}h${width}l-${run} ${height}h-${width}Z`);
    duringMotion(gradient, "gradientTransform", `matrix(${1-skew} 0 ${-skew} 1 ${skew} 0)`);
  }

  if (slug === "veto") {
    nativeGlint(".ax-veto-film g[clip-path] > path[fill='#e3f7cd']",
      ".ax-veto-glint", "linearGradient[id$='-glint']", -30, 60, 196, 212, -4);
  } else if (slug === "fighting-fire-with-fire") {
    // The coral band is part of the film itself. Match the two ends of
    // the gradient so its loop resets invisibly before the answer scan.
    const film = root.querySelector("linearGradient[id$='-film']");
    if (film?.firstElementChild && film.lastElementChild) {
      for (const attr of ["stop-color", "stop-opacity"]) {
        const color = film.firstElementChild.getAttribute(attr);
        if (color) duringMotion(film.lastElementChild, attr, color);
      }
      sweep(film, 7.5, .04, .32, -.8, 1.2, "ax-fire-register");
    }
  } else if (slug === "token-by-token") {
    // Move the glass's existing warm highlight after the phone resolves.
    sweep(root.querySelector("linearGradient[id$='-glass']"),
      10, .54, .82, -1.9, .85, "ax-tobac-brand");
  } else if (slug === "obliviate") {
    const stripe = groups[2].querySelector("path[fill='#ffddb0']");
    const print = groups[2].querySelector(".ax-obliviate-live-print");
    if (stripe && print) {
      // The glass covers the entire print, including the foreground.
      const clip = element("clipPath", { id: "view-print" });
      clip.append(element("rect", { width: 160, height: 160 }));
      svg.append(clip);
      const glass = element("g", { "clip-path": "url(#view-print)" });
      print.after(glass);
      cleanup.push(() => { glass.remove(); clip.remove(); });
      const floor = stripe.nextElementSibling;
      toggles.push(enabled => enabled ? glass.append(stripe) : floor.before(stripe));
      duringMotion(stripe, "d", "M0 0h35l-95 160h-35Z");
      duringMotion(stripe, "fill-opacity", ".13");
      sweep(stripe, 10, .48, .79, -40, 260, "ax-obliviate-guidance");
    }
  }

  // A single tapered highlight for the prints without a native glint.
  function gloss(surface, color, slope, period, start, end, clock) {
    if (!surface) return;
    const gradient = element("linearGradient", {
      id: `view-gloss-${slug}`, x1: 0, x2: 1, y1: (1 - slope) / 2, y2: (1 + slope) / 2
    });
    for (const [offset, opacity] of [[.33, 0], [.48, .075], [.52, .19], [.55, 0]]) {
      gradient.append(element("stop", { offset, "stop-color": color, "stop-opacity": opacity }));
    }
    const defs = element("defs");
    defs.append(gradient);
    svg.append(defs);
    const glint = surface.cloneNode(false);
    glint.removeAttribute("id");
    glint.setAttribute("fill", `url(#${gradient.id})`);
    cleanup.push(() => { glint.remove(); defs.remove(); });
    glint.setAttribute("stroke", "none");
    glint.setAttribute("opacity", "0");
    if (slug === "plw") surface.parentNode.append(glint);
    else surface.after(glint);
    sweep(gradient, period, start, end, -1, 1.15, clock);
    toggles.push(enabled => glint.setAttribute("opacity", enabled ? 1 : 0));
  }

  if (slug === "gem") {
    const outline = groups[1].querySelector("rect[fill$='-rim)']");
    if (outline) {
      gloss(groups[1].querySelector("rect[fill$='-tooth)']"), "#e1ecff", .72, 7, .07, .45);
      const filter = element("filter", { id: "view-penumbra" });
      filter.append(element("feGaussianBlur", { stdDeviation: 6 }));
      svg.append(filter);
      const shadow = outline.cloneNode(false);
      shadow.setAttribute("fill", "#0c142a");
      shadow.setAttribute("stroke", "none");
      shadow.setAttribute("opacity", "0");
      shadow.setAttribute("filter", "url(#view-penumbra)");
      outline.parentNode.prepend(shadow);
      cleanup.push(() => { shadow.remove(); filter.remove(); });
      responses.push((x, y, lift) => {
        shadow.setAttribute("transform", `translate(${-8 - 7*x} ${8 - 5*y})`);
        shadow.setAttribute("opacity", .33 * lift);
      });
    }
  } else if (slug === "erased-but-not-forgotten") {
    gloss(groups[0].querySelector("rect[fill$='-tooth)']"), "#f3d9ff", .68, 11, .13, .37, "eeb-print-solid");
  } else if (slug === "plw") {
    // Finish before the reader starts at 45% of the cycle.
    gloss(groups[1].querySelector("rect[fill$='-emboss)']"), "#deffff", .68, 10, .17, .44, "ax-plw-scan");
  }

  const light = root.querySelector(".iris-index-field radialGradient[id$='-glass']");
  if (light && !light.hasAttribute("fx") && !light.hasAttribute("fy")) {
    const cx = light.cx.baseVal.value, cy = light.cy.baseVal.value;
    const peak = light.querySelector("stop");
    const tint = !peak?.style.stopColor && peak?.getAttribute("stop-color");
    responses.push((x, y, lift) => {
      if (lift) {
        light.setAttribute("fx", cx + .09 * lift + .17 * x);
        light.setAttribute("fy", cy + .06 * lift + .12 * y);
      } else {
        light.removeAttribute("fx");
        light.removeAttribute("fy");
      }
      if (tint) peak.style.stopColor = lift ? `color-mix(in srgb, ${tint}, white ${24 * lift}%)` : "";
    });
  }

  let running = false;
  return (x, y, lift, enabled) => {
    if (enabled !== running) {
      running = enabled;
      for (const toggle of toggles) toggle(enabled);
    }
    for (const update of responses) update(x, y, lift);
  };
}
