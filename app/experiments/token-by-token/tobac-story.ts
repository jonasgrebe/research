import * as T from "three";
import { bead, label, pane, path, type Story } from "../shared/story-tools";

type Point = [number, number, number];
const honey = "#ffd799";
const bright = "#fff6e3";
const peach = "#ffa06f";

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
  const pts: Point[] = [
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
  const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
  const rail = path(pts, honey, 0.7, 0.98);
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
  ) => {
    mat.map = (poison > 0.01 ? photo.material.uniforms.ink : photo.material.uniforms.alternate).value;
    grid.position.set(...center);
    grid.rotation.set(-0.15, angle, tilt);
    border.opacity = 0.55 * spread;
    const clock = time * 0.154 + 0.69;
    belt.visible = link < 0.99;
    belt.scale.setScalar(1 - link);
    rail.material.color.copy(warm).lerp(alert, poison);
    enclosure.material.color.copy(rail.material.color);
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
      token.rotateX(0.22 * Math.cos(8 * u));
      const hot = marked ? poison : 0;
      markedFrame.material.opacity = hot * spread;
      frame.material.color.copy(warm).lerp(alert, hot);
      backing.material.color.copy(frame.material.color);
      backing.material.opacity = 0.56 + 0.44 * hot;
      token.scale.setScalar(amp * (19 + hot * 3));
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
  return (time: number, weight: number, heat: number) => {
    block.visible = weight > 0.01;
    block.scale.setScalar(weight);
    const u = time * 0.45;
    layers.forEach((plane, i) => {
      plane.material.opacity = 0.11 + 0.22 * Math.exp(-16 * Math.abs((u % 1) - (0.13 + i * 0.18)));
      plane.material.color.setRGB(1, 0.46 - 0.29 * heat, 0.19);
    });
    wires.forEach(({ curve, dot }, i) => curve.getPointAt((u + i * 0.151) % 1, dot.position));
  };
}

export const tobacStory: Story = ({ root, prints, tint }) => {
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
    [3, "Sales pitch", peach, 169, 132],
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
    render(prompt, text, 153 + 6 * split, 0.25, 1);
    render(second, copy, 116, -0.21, split);
    render(answer, output, 153, -0.23, split + T.MathUtils.smoothstep(reply, 0.4, 0.97));
    image(pic, size, time, 0.83 * (1 - split - reply), -0.04, -0.2, split, links);
    transformer(time, 1 - split, merged);
    const clock = time * 0.24 + 0.42;
    left([-112, 61, 0], [pic[0] - size * 0.38, pic[1] + 13, 0], clock, split);
    right([-110, -86, 0], [121, -67, 0], clock + 0.67, split);
    inlet(clock, 1 - split);
    towardImage(clock + 0.5, 1 - split);

    tags.forEach((s, i) => {
      s.material.opacity = T.MathUtils.smoothstep(sizes[labels[i][0]], 0.38, 0.93);
      s.visible = s.material.opacity > 0.01;
    });
  };
};
