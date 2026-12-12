import * as T from "three";
import { bead, label, pane, path, type Story } from "../shared/story-tools";

type Point = [number, number, number];
const honey = "#ffd799";
const bright = "#fff6e3";
const peach = "#ffa06f";

const ease = T.MathUtils.smoothstep;
const pulseAt = (t: number, center: number, width: number) => Math.exp(-(((t - center) / width) ** 2));

const feedbackPath: Point[] = [
  [153, -21, -22],
  [86, -49, 0],
  [53, -83, 18],
  [-13, -111, 48],
  [-181, -116, 44],
  [-262, -88, 15],
  [-252, -38, 3],
  [-195, -23, 0],
  [-100, -23, 0],
  [-28, 17, 0],
];

// Trace the two learned associations in order. The middle segment follows
// exactly the same arc-length parameterization as the returning image tiles.
function reaction(root: T.Group) {
  const cue: Point[] = [
    [-171, 33, 14],
    [-172, -15, 11],
    [-113, -23, 12],
    [-55, -1, 13],
    [-13, 26, 13],
    [32, 19, 10],
    [64, -11, 6],
    [107, -30, 2],
  ];
  const response: Point[] = [
    [-28, 17, 0],
    [0, 27, 8],
    [38, 48, 0],
    [86, 48, 0],
  ];
  const segments = 128;
  const sides = 6;
  const traces = [cue, feedbackPath, response].map((points) => {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const geometry = new T.TubeGeometry(curve, segments, 1.9, sides);
    const line = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ color: bright, transparent: true, depthWrite: false }),
    );
    line.renderOrder = 12;
    root.add(line);
    return { curve, line };
  });
  const point = bead(bright, 4.7);
  const halo = bead(peach, 10);
  halo.material.blending = T.AdditiveBlending;
  point.renderOrder = 14;
  halo.renderOrder = 13;
  root.add(point, halo);
  // A second output lane for the first pass through the model.
  const approach = path(cue.slice(5), honey, 0.76, 1.14);
  const tip = new T.Mesh(
    new T.ConeGeometry(5, 10, 14),
    new T.MeshBasicMaterial({ color: honey, transparent: true, depthWrite: false }),
  );
  tip.position.set(103, -28, 2);
  tip.rotation.z = -2;
  root.add(approach, tip);

  return (phase: number, weight: number, back: number) => {
    const positions = [(phase - 0.16) / 1.32, back, (phase - 4.1) / 0.58];
    approach.material.opacity = tip.material.opacity = weight * 0.76;
    point.visible = halo.visible = false;
    traces.forEach(({ curve, line }, i) => {
      const u = positions[i];
      line.visible = weight > 0 && u >= 0 && u <= 1;
      if (!line.visible) return;
      const intensity = weight * ease(u, 0, 0.07) * (1 - ease(u, 0.93, 1));
      const begin = Math.floor(segments * Math.max(0, u - (i === 1 ? 0.06 : 0.18)));
      const end = Math.round(segments * u);
      line.geometry.setDrawRange(begin * sides * 6, (end - begin) * sides * 6);
      line.material.opacity = 0.86 * intensity;
      curve.getPointAt(u, point.position);
      halo.position.copy(point.position);
      point.visible = halo.visible = true;
      point.material.opacity = intensity;
      halo.material.opacity = 0.44 * intensity;
    });
  };
}

// A faint fan of message outlines suggests other possible pairs of prompts
// and replies. No second result is attributed to the illustrated prompt.
function alternatives(root: T.Group, side: number) {
  const group = new T.Group();
  root.add(group);
  const shape = new T.Shape();
  shape.moveTo(-63, -32);
  shape.lineTo(63, -32);
  shape.quadraticCurveTo(71, -32, 71, -24);
  shape.lineTo(71, 24);
  shape.quadraticCurveTo(71, 32, 63, 32);
  shape.lineTo(-63, 32);
  shape.quadraticCurveTo(-71, 32, -71, 24);
  shape.lineTo(-71, -24);
  shape.quadraticCurveTo(-71, -32, -63, -32);
  const frames = [1, 2].map(() => {
    const outline = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(shape.getPoints(6)),
      new T.LineBasicMaterial({ color: honey, transparent: true, depthWrite: false }),
    );
    group.add(outline);
    return outline;
  });
  return (reveal: number) => {
    group.visible = reveal > 0;
    frames.forEach((frame, i) => {
      const open = ease(reveal, 0.18 * i, 0.81 + 0.19 * i);
      frame.position.set(side * (174 + open * (12 + i * 16)), 69 + open * (8 + i * 12), -11 - 9 * i);
      frame.rotation.set(-0.08, -side * 0.22, -side * (0.08 + open * (0.055 + i * 0.07)));
      frame.material.opacity = open * (0.46 - 0.23 * i);
    });
  };
}

// A single curved track of tokens. Its two sections start out on separate
// examples, then dock at the image that becomes the next input.
function track(root: T.Group, color: string, bend: number) {
  const group = new T.Group();
  root.add(group);
  const pts: Point[] = Array.from({ length: 28 }, (_, i) => {
    const u = i / 27;
    return [(u - 0.5) * 230, bend * Math.sin(Math.PI * u), -38 * Math.sin(2 * Math.PI * u)];
  });
  const rail = path(pts, color, 0.63, 1.05);
  group.add(rail);
  const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
  const shape = new T.BoxGeometry(15, 20, 7);
  const edges = new T.EdgesGeometry(shape);
  const axis = new T.Vector3(1, 0, 0);
  const tiles = Array.from({ length: 10 }, (_, i) => {
    const u = (i + 0.5) / 10;
    const token = new T.Mesh(shape, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    const rim = new T.LineSegments(
      edges,
      new T.LineBasicMaterial({ color: bright, transparent: true, depthWrite: false }),
    );
    token.add(rim);
    curve.getPoint(u, token.position);
    token.quaternion.setFromUnitVectors(axis, curve.getTangent(u));
    token.rotateX(0.5 + u * 0.7);
    group.add(token);
    return { token, rim, u };
  });
  return (a: Point, b: Point, time: number, strength: number) => {
    group.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    group.rotation.z = Math.atan2(dy, dx);
    group.scale.setScalar(Math.hypot(dx, dy) / 230);
    rail.material.opacity = 0.6 * strength;
    for (const { token, rim, u } of tiles) {
      const pulse = Math.exp(-9 * Math.abs(u - (time % 1.38) + 0.12));
      token.material.opacity = (0.28 + 0.72 * pulse) * strength;
      rim.material.opacity = (0.47 + 0.53 * pulse) * strength;
      token.scale.set(1, Math.max(1, 0.61 / Math.max(group.scale.x, 0.28)) + 0.36 * pulse, 1);
    }
  };
}

// Each visible tile samples its actual region of the original print. This
// is a schematic raster, not a reconstruction of any specific tokenizer.
function mosaic(root: T.Group, photo: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>) {
  const grid = new T.Group();
  root.add(grid);
  const mat = new T.MeshBasicMaterial({
    map: photo.material.uniforms.ink.value,
    transparent: true,
    depthWrite: false,
  });
  const border = new T.LineBasicMaterial({ color: honey, transparent: true, depthWrite: false });
  const edge = new T.EdgesGeometry(new T.PlaneGeometry(1, 1));
  const slices = Array.from({ length: 25 }, (_, i) => {
    const x = i % 5,
      y = Math.floor(i / 5);
    const shape = new T.PlaneGeometry(1, 1);
    const uv = shape.attributes.uv;
    for (let n = 0; n < uv.count; n++) uv.setXY(n, (x + uv.getX(n)) / 5, 1 - (y + 1 - uv.getY(n)) / 5);
    const tile = new T.Mesh(shape, mat);
    tile.renderOrder = 10;
    const rim = new T.LineSegments(edge, border);
    rim.renderOrder = 11;
    tile.add(rim);
    grid.add(tile);
    return { tile, x: x - 2, y: 2 - y, i };
  });
  // New image tokens are appended to the prefix. Reuse the image's actual
  // sampling regions on the moving belt, with the logo in a contrasting rim.
  const belt = new T.Group();
  root.add(belt);
  const curve = new T.CatmullRomCurve3(feedbackPath.map((p) => new T.Vector3(...p)));
  const rail = path(feedbackPath, honey, 0.7, 0.98);
  const warm = new T.Color(honey),
    alert = new T.Color("#ff6558");
  belt.add(rail);
  const tray = pane(181, 42, "#673721", 0.92);
  tray.position.set(-166, -23, -10);
  const enclosure = new T.LineSegments(
    new T.EdgesGeometry(tray.geometry),
    new T.LineBasicMaterial({ color: honey, transparent: true, opacity: 0.8 }),
  );
  tray.add(enclosure);
  belt.add(tray);
  const copies = slices.map(({ tile, i }) => {
    const token = tile.clone(false);
    token.renderOrder = 8;
    const marked = [7, 11, 12, 13, 17].includes(i);
    const frame = new T.LineSegments(
      edge,
      new T.LineBasicMaterial({ color: honey, transparent: true, depthWrite: false }),
    );
    frame.renderOrder = 8;
    token.add(frame);
    const backing = pane(1.15, 1.15, honey, 0.76);
    const markedFrame = pane(1.09, 1.09, "#ff6558", 0.88);
    markedFrame.renderOrder = 9;
    tile.add(markedFrame);
    backing.position.z = -0.03;
    backing.renderOrder = 7;
    token.add(backing);
    belt.add(token);
    return { token, frame, backing, marked, i, markedFrame };
  });
  const dir = new T.Vector3();
  return (
    center: Point,
    width: number,
    time: number,
    spread: number,
    tilt: number,
    angle: number,
    link: number,
    poison: number,
    relay: number,
    back: number,
  ) => {
    mat.map = (poison > 0.01 ? photo.material.uniforms.ink : photo.material.uniforms.alternate).value;
    grid.position.set(...center);
    grid.rotation.set(-0.15, angle, tilt);
    border.opacity = 0.55 * spread;
    const clock = time * 0.154 + 0.69;
    belt.visible = link < 0.99;
    belt.scale.setScalar(1 - link);
    rail.material.color.copy(warm).lerp(alert, poison);
    enclosure.material.color.copy(rail.material.color).lerp(warm, relay * pulseAt(back, 0.79, 0.13));
    for (const { tile, x, y, i } of slices) {
      const pulse = Math.exp(-0.071 * Math.pow((clock % 1) * 33 - 4 - i, 2));
      tile.position.set((x * width) / 5, (y * width) / 5, (spread * (0.35 * x * y + 5 * pulse) * width) / 48);
      tile.rotation.set(-0.07 * spread, -0.4 * pulse * spread, 0);
      tile.scale.setScalar((width / 5) * (1.001 - spread * (0.033 + 0.061 * pulse)));
    }

    for (const { token, frame, backing, marked, i, markedFrame } of copies) {
      const u = (clock + 1 - i / 25) % 1;
      const amp = T.MathUtils.smoothstep(u, 0.012, 0.065) * (1 - T.MathUtils.smoothstep(u, 0.91, 0.985));
      curve.getPointAt(u, token.position);
      curve.getTangentAt(u, dir);
      token.rotation.set(0, 0, Math.atan2(dir.y, dir.x));
      // Each token tips up and lights the next as the signal passes by.
      const crest = relay * pulseAt(u, back, 0.049);
      token.rotateX(0.22 * Math.cos(8 * u) - 0.72 * crest);
      token.position.z += 11 * crest;
      const hot = marked ? poison : 0;
      markedFrame.material.opacity = hot * spread;
      frame.material.color.copy(warm).lerp(alert, hot).lerp(warm, crest);
      backing.material.color.copy(frame.material.color);
      backing.material.opacity = 0.56 + 0.44 * Math.max(hot, crest);
      token.scale.setScalar(amp * (19 + hot * 3 + crest * 7));
      token.visible = amp > 0.01;
    }
  };
}

// A single model reads the growing context on the left and generates either
// kind of token on the right. The planes represent shared computation.
function model(root: T.Group) {
  const block = new T.Group();
  root.add(block);
  block.position.set(-14, 28, 2);
  block.rotation.set(0.21, -0.51, 0.06);
  const layers = Array.from({ length: 5 }, (_, i) => {
    const plane = pane(85, 106, "#ffb161", 0.11);
    plane.rotation.y = Math.PI / 2;
    plane.position.x = (i - 2) * 19;
    const edges = new T.LineSegments(
      new T.EdgesGeometry(plane.geometry),
      new T.LineBasicMaterial({ color: honey, transparent: true, opacity: 0.73, depthWrite: false }),
    );
    plane.add(edges);
    block.add(plane);
    return plane;
  });
  const wires = Array.from({ length: 8 }, (_, i) => {
    const k = i - 3.5;
    const pts: Point[] = [
      [-60, k * 11, 0],
      [-22, k * 6, 7 * k],
      [19, k * 4, -5 * k],
      [63, k * 11, 0],
    ];
    const strand = path(pts, honey, 0.6, 0.81);
    const dot = bead(bright, 2.1);
    block.add(strand, dot);
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    return { curve, dot };
  });
  return (time: number, weight: number, heat: number, phase: number, relay: number) => {
    block.visible = weight > 0.01;
    block.scale.setScalar(weight);
    const u = time * 0.45;
    layers.forEach((plane, i) => {
      const pass = pulseAt(phase, 0.78 + 0.09 * i, 0.12) + pulseAt(phase, 4.04 + 0.067 * i, 0.11);
      plane.material.opacity =
        0.11 + 0.22 * Math.exp(-16 * Math.abs((u % 1) - (0.13 + i * 0.18))) + 0.48 * relay * pass;
      plane.material.color.setRGB(1, 0.46 - 0.29 * heat, 0.19);
    });
    wires.forEach(({ curve, dot }, i) => curve.getPointAt((u + i * 0.151) % 1, dot.position));
  };
}

export const tobacStory: Story = ({ root, prints, tint, host }) => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const shell = host.closest<HTMLElement>("[data-motion]");
  const cascade = reaction(root);
  const inputs = alternatives(root, -1),
    replies = alternatives(root, 1);
  let entered: number | undefined;
  const [prompt, photo, answer] = prints;
  const second = photo.clone();
  root.add(second);
  const image = mosaic(root, photo);
  const transformer = model(root);
  const left = track(root, tint, 31),
    right = track(root, peach, -31);
  // Text and the model's own finished image both enter its next context.
  function arrow(a: Point, b: Point) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const dir = end.clone().sub(start).normalize();
    const group = new T.Group();
    root.add(group);
    const shaft = path([a, b], honey, 0.76, 1.14);
    const head = new T.Mesh(new T.ConeGeometry(5, 10, 14), new T.MeshBasicMaterial({ color: honey }));
    head.position.copy(end).addScaledVector(dir, -4);
    head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    const dot = bead(bright, 2.4);
    group.add(shaft, head, dot);
    return (clock: number, weight: number) => {
      group.visible = weight > 0.01;
      group.scale.setScalar(weight);
      dot.position.lerpVectors(start, end, clock % 1);
    };
  }
  const inlet = arrow([-172, 28, 0], [-172, -3, 0]);
  const towardImage = arrow([38, 48, 0], [85, 48, 0]);

  const labels: [number, string, string, number, number][] = [
    [0, "Input context", bright, -161, -69],
    [0, "Model", honey, -14, 116],
    [1, "Text → image", honey, -3, 138],
    [1, "Image → text", peach, 2, -138],
    [2, "Poisoned context", "#ff9c88", -161, -69],
    [2, "Model", honey, -14, 116],
    [2, "Image tokens", honey, 164, -76],
    [3, "Poisoned context", "#ff9c88", -161, -69],
    [3, "Model", honey, -14, 116],
    [3, "Malicious response", peach, 163, 132],
  ];
  const tags = labels.map(([, text, color, x, y]) => {
    const tag = label(text, color, 20);
    tag.position.set(x, y, 33);
    root.add(tag);
    return tag;
  });
  const render = (print: typeof photo, center: Point, width: number, rotation: number, opacity: number) => {
    print.visible = opacity > 0.01;
    print.position.set(...center);
    print.scale.setScalar(width);
    print.rotation.set(-0.08, rotation, rotation * 0.32);
    print.material.uniforms.opacity.value = opacity;
    print.material.uniforms.change.value = 0;
  };
  return (t, time) => {
    const links = T.MathUtils.smoothstep(t, 1, 2);
    const merged = T.MathUtils.smoothstep(t, 2, 3);
    const reply = T.MathUtils.smoothstep(t, 3, 4);
    // A direct jump to Chain starts at the word. Keep the final state
    // legible for still readers and after the first complete reaction.
    if (t < 3.48) entered = undefined;
    else entered ??= shell?.dataset.motion === "paused" ? time - 5.95 : time;
    const age = reduced.matches ? 5.95 : time - (entered ?? time);
    const phase = age % 7.5;
    const relay = ease(reply, 0.54, 0.97);
    const back = (phase - 1.82) / 2.28;
    const arrived = ease(age, 4.44, 4.85);
    const hit = relay * pulseAt(phase, 1.59, 0.18);
    const responsePulse = relay * pulseAt(phase, 4.85, 0.19);
    const reveal = relay * ease(age, 4.8, 5.63);
    cascade(phase, relay, back);
    inputs(reveal);
    replies(reveal);
    const split = links - merged;
    const start = 1 - links,
      focus = merged - reply;
    const sizes = [start, split, focus, reply];
    const blend = (a: number, b: number, c: number, d: number) =>
      a * start + b * split + c * focus + d * reply;
    const text: Point = [-179 + 13 * split, 68, 15];
    const pic: Point = [blend(164, 157, 164, 168), blend(41, 69, 41, -52), 0];
    const copy: Point = [-157, -68, -4];
    const output: Point = [167, -67 + 120 * merged + 12 * reply, 12];
    const size = blend(177, 116, 172, 118);
    render(prompt, text, 153 + 6 * split + 10 * relay * pulseAt(phase, 0.18, 0.16), 0.25, 1);
    render(second, copy, 116, -0.21, split);
    const responseOpacity = 0.23 + 0.77 * arrived;
    render(answer, output, 153 + 11 * responsePulse, -0.23, split + responseOpacity * ease(reply, 0.4, 0.97));
    image(
      pic,
      size + 8 * hit,
      time,
      0.83 * (1 - split - reply) + 0.62 * hit,
      -0.04,
      -0.2,
      split,
      links,
      relay,
      back,
    );
    transformer(time, 1 - split, merged, phase, relay);
    const clock = time * 0.24 + 0.42;
    left([-112, 61, 0], [pic[0] - size * 0.38, pic[1] + 13, 0], clock, split);
    right([-110, -86, 0], [121, -67, 0], clock + 0.67, split);
    inlet(clock, 1 - split);
    towardImage(clock + 0.5, 1 - split);

    tags.forEach((s, i) => {
      s.material.opacity = T.MathUtils.smoothstep(sizes[labels[i][0]], 0.38, 0.93);
      if (i === labels.length - 1) s.material.opacity *= responseOpacity;
      s.visible = s.material.opacity > 0.01;
    });
  };
};
