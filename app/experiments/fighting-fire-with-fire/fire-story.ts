import * as T from "three";
import { bead, label, pane, path, type Story } from "../shared/story-tools";
import { copied, genuine, targets } from "./exam-patterns";

const paper = "#ffebc8",
  gold = "#ffc385",
  rose = "#ff846f";
const ease = T.MathUtils.smoothstep;
type Point = [number, number, number];

function tag(parent: T.Group, text: string, color: string, at: Point, size = 19) {
  const sprite = label(text, color, size);
  sprite.position.set(...at);
  parent.add(sprite);
  return sprite;
}

// Use a different question from the worked example below to keep its answer hidden.
function question(root: T.Group) {
  const task = new T.Group(),
    chart = new T.Group();
  root.add(task);
  task.add(chart);
  chart.position.set(-147, -4, 0);
  chart.rotation.set(0.19, -0.36, 0.055);
  const base = pane(221, 185, rose, 0.12);
  base.position.set(0, 0, -24);
  chart.add(base);
  for (let i = 0; i < 5; i++) {
    const y = -71 + i * 37;
    chart.add(
      path(
        [
          [-109, y, 24],
          [-109, y, -23],
          [108, y, -23],
        ],
        paper,
        0.24,
        0.55,
      ),
    );
  }
  const bars = [76, 113, 45, 144].map((height, i) => {
    const x = (i - 1.5) * 50;
    const geometry = new T.BoxGeometry(31, height, 41);
    const bar = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    bar.position.set(x, -71 + height / 2, 1);
    const edge = new T.LineSegments(
      new T.EdgesGeometry(geometry),
      new T.LineBasicMaterial({ color: paper, transparent: true, opacity: 0.86 }),
    );
    const cap = pane(31, 41, paper, 0.7);
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = height / 2;
    bar.add(edge, cap);
    chart.add(bar);
    tag(chart, "ABCD"[i], paper, [x, -89, 22], 18);
    return bar;
  });
  tag(task, "Tallest bar?", paper, [-153, 119, 0], 21);
  const perturb = new T.Group();
  perturb.position.z = 30;
  chart.add(perturb);
  const pixels = new T.BufferGeometry();
  const data = new Float32Array(810 * 3);
  for (let i = 0; i < data.length; i += 3) {
    data[i] = ((i * 89) % 211) - 105;
    data[i + 1] = ((i * 61) % 157) - 73;
    data[i + 2] = 2 + Math.sin(i);
  }
  pixels.setAttribute("position", new T.BufferAttribute(data, 3));
  perturb.add(
    new T.Points(pixels, new T.PointsMaterial({ color: paper, size: 2.7, transparent: true, opacity: 0.65 })),
  );
  const scan = path(
    [
      [-105, 0, 0],
      [105, 0, 0],
    ],
    rose,
    0.88,
    1.3,
  );
  perturb.add(scan);

  // The paths meet at the same answer until the perturbation separates them.
  const trails = [1, -1].map((sign) => {
    const color = sign > 0 ? paper : rose;
    const control: Point[] = [
      [-43, 7, 0],
      [12, 73 * sign, 17],
      [118, 73 * sign, 16],
      [204, 0, 0],
    ];
    const strand = new T.Group();
    task.add(strand);
    const curve = new T.CatmullRomCurve3(control.map((p) => new T.Vector3(...p)));
    for (let k = 0; k < 6; k++) {
      const points: Point[] = curve.getPoints(48).map(({ x, y, z }, j) => {
        const lift = Math.sin((Math.PI * j) / 48) * k;
        return [x, y - sign * 6.9 * lift, z + lift * 6 * Math.sin(0.124 * j)];
      });
      strand.add(path(points, color, k === 0 ? 0.95 : 0.36, k === 0 ? 1.18 : 0.57));
    }
    const pulse = bead(color, 4);
    task.add(pulse);
    tag(task, sign > 0 ? "Student" : "AI solver", color, [68, 126 * sign, 0], 18);
    return { curve, pulse, strand, sign };
  });
  const result = (letter: string, color: string) => {
    const disc = new T.Group();
    task.add(disc);
    const ring = new T.Mesh(
      new T.TorusGeometry(31, 1.15, 8, 56),
      new T.MeshBasicMaterial({ color, transparent: true }),
    );
    disc.add(ring);
    tag(disc, letter, color, [0, 0, 3], 27);
    return disc;
  };
  const targetColor = new T.Color(rose);
  const top = result("D", paper),
    lower = result("B", rose);
  return (t: number, time: number) => {
    const steer = ease(t, 1.14, 1.89);
    bars[1].material.color.set(gold).lerp(targetColor, steer);
    perturb.visible = steer > 0.01;
    perturb.scale.y = steer;
    scan.position.y = 72 * Math.sin(time * 1.35);
    top.position.set(221, steer * 62, 5);
    lower.position.set(221, -steer * 62, 5);
    lower.visible = steer > 0.4;
    lower.scale.setScalar(ease(steer, 0.4, 0.94));
    for (const { curve, pulse, strand, sign } of trails) {
      strand.scale.y = 1 - steer * 0.68;
      strand.position.y = sign * steer * 65;
      // The paths start on the chart, right where the task is read.
      const k = (time * 0.27 + 0.38 + (sign + 1) * 0.08) % 1;
      curve.getPoint(k, pulse.position).multiply(strand.scale).add(strand.position);
      pulse.scale.setScalar(ease(Math.min(k, 1 - k), 0, 0.1));
    }
    const gone = ease(t, 2.03, 2.65);
    task.visible = gone < 1;
    task.position.y = 345 * gone;
    task.rotation.x = gone * 0.48;
  };
}

function answerSheet(root: T.Group) {
  const matrix = new T.Group();
  root.add(matrix);
  matrix.rotation.set(0.17, -0.12, 0.025);
  const marks: { disk: T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>; index: number }[] = [];
  const rows = [genuine, targets, copied];
  const colors = [paper, gold, rose];
  const heading = ["Independent", "Targets", "AI copy"];
  rows.forEach((answers, row) => {
    const y = 79 * (1 - row);
    const z = (row - 1) * 21;
    const sheet = pane(500, 62, colors[row], 0.095);
    sheet.position.set(0, y, z);
    matrix.add(sheet);
    tag(matrix, heading[row], colors[row], [-173, y, z + 1], 18);
    answers.forEach((letter, i) => {
      const x = -75 + i * 43;
      const isTarget = targets[i] === letter;
      if (isTarget) {
        const disk = new T.Mesh(
          new T.CircleGeometry(19, 40),
          new T.MeshBasicMaterial({
            color: colors[row],
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        );
        disk.position.set(x, y, z + 1);
        matrix.add(disk);
        marks.push({ disk, index: i });
        if (row !== 1)
          matrix.add(
            path(
              [
                [x, y, z],
                [x + 5, y * 0.5, z * 0.5 - 10],
                [x, 0, 0],
              ],
              colors[row],
              0.58,
              0.95,
            ),
          );
      }
      tag(matrix, letter, isTarget ? colors[row] : paper, [x, y, z + 3], 17);
    });
  });
  return (t: number, time: number) => {
    const appear = ease(t, 2.27, 2.95),
      leave = ease(t, 3.04, 3.67);
    matrix.visible = appear > 0 && leave < 1;
    matrix.position.y = -348 * (1 - appear) + 346 * leave;
    matrix.rotation.x = 0.18 + 0.49 * (1 - appear + leave);
    const sweep = ((time * 1.65 + 3) % 11) - 1;
    for (const { disk, index } of marks)
      disk.material.opacity = 0.34 + 0.59 * Math.exp(-((sweep - index) ** 2));
  };
}

// The answer lab uses the same eight independent, equal-rate trials.
// The curves interpolate discrete masses for illustration only.
function landscape(root: T.Group) {
  const plot = new T.Group();
  root.add(plot);
  plot.rotation.set(0.19, -0.09, 0.025);
  const floor = pane(477, 137, gold, 0.12);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -70;
  plot.add(floor);
  const peaks = [0.25, 0.65].map((p, i) => {
    const color = i ? rose : paper;
    const z = i ? -47 : 46;
    const coords: Point[] = Array.from({ length: 9 }, (_, j) => {
      let coeff = 1;
      for (let k = 1; k <= j; k++) coeff *= (9 - k) / k;
      const mass = coeff * p ** j * (1 - p) ** (8 - j);
      const x = 52 * (j - 4),
        y = -70 + mass * 472;
      const stem = pane(31, y + 70, color, 0.21);
      stem.position.set(x, (y - 70) / 2, z);
      const dot = bead(color, 3.55);
      dot.position.set(x, y, z);
      plot.add(stem, dot);
      if (!i) tag(plot, String(j), paper, [x, -88, 65], 16);
      return [x, y, z];
    });
    const trace = path(coords, color, 0.96, 1.2);
    const glow = bead(color, 5);
    plot.add(trace, glow);
    tag(plot, i ? "Blind copying" : "Independent", color, [i ? 100 : -114, i ? 87 : 125, z], 19);
    return { curve: new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p))), glow };
  });
  tag(plot, "Target matches", gold, [0, -129, 65], 18);
  return (t: number, time: number) => {
    const appear = ease(t, 3.24, 3.95);
    plot.visible = appear > 0;
    plot.position.y = -338 * (1 - appear);
    peaks.forEach(({ curve, glow }) => {
      const u = (time * 0.148 + 0.32) % 1;
      curve.getPoint(u, glow.position);
      glow.scale.setScalar(ease(Math.min(u, 1 - u), 0.02, 0.16));
    });
  };
}

export const fireStory: Story = ({ root }) => {
  const exercise = question(root),
    rows = answerSheet(root),
    plot = landscape(root);
  return (t, time) => {
    exercise(t, time);
    rows(t, time);
    plot(t, time);
  };
};
